/* WinBuzz Admin clone — client glue (Materialize + fetch API actions). */
(function ($, M) {
  'use strict';

  var csrfMeta = document.querySelector('meta[name="csrf-token"]');
  var CSRF = csrfMeta ? csrfMeta.getAttribute('content') : '';

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function toast(message, kind) {
    if (!message) return;
    var cls = kind === 'red' || kind === 'error' ? 'adm-toast toast-red'
      : kind === 'amber' ? 'adm-toast toast-amber'
      : kind === 'green' || kind === 'success' ? 'adm-toast toast-green'
      : 'adm-toast';
    if (window.M && M.toast) {
      M.toast({ html: '<span class="adm-toast-text">' + esc(message) + '</span>', classes: cls, displayLength: 3200 });
    } else {
      // eslint-disable-next-line no-alert
      window.alert(message);
    }
  }
  window.admToast = toast;

  function flash(message, kind) {
    try {
      sessionStorage.setItem('adm_flash', JSON.stringify({ message: message, kind: kind || 'green' }));
    } catch (e) { /* ignore */ }
  }
  window.admFlash = flash;

  // Pick up flash from sessionStorage or ?msg= in the URL (after redirects).
  function consumeFlash() {
    var shown = false;
    try {
      var raw = sessionStorage.getItem('adm_flash');
      if (raw) {
        sessionStorage.removeItem('adm_flash');
        var data = JSON.parse(raw);
        if (data && data.message) { toast(data.message, data.kind); shown = true; }
      }
    } catch (e) { /* ignore */ }
    if (!shown) {
      try {
        var params = new URLSearchParams(window.location.search);
        var msg = params.get('msg');
        if (msg) {
          toast(msg, params.get('mtype') || 'green');
          params.delete('msg');
          params.delete('mtype');
          var q = params.toString();
          window.history.replaceState({}, '', window.location.pathname + (q ? '?' + q : '') + window.location.hash);
        }
      } catch (e) { /* ignore */ }
    }
  }

  function apiRequest(url, options) {
    options = options || {};
    var headers = Object.assign({
      'Accept': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      'X-CSRF-TOKEN': CSRF
    }, options.headers || {});
    var init = {
      method: options.method || 'POST',
      credentials: 'same-origin',
      headers: headers
    };
    if (options.body !== undefined) {
      if (typeof options.body === 'string') {
        headers['Content-Type'] = 'application/json';
        init.body = options.body;
      } else {
        headers['Content-Type'] = 'application/json';
        init.body = JSON.stringify(options.body);
      }
    }
    return fetch(url, init).then(function (res) {
      return res.text().then(function (text) {
        var json = null;
        try { json = text ? JSON.parse(text) : null; } catch (e) { json = null; }
        if (res.status === 401 || res.status === 419) {
          toast((json && json.message) || 'Your session has expired. Signing you in again...', 'red');
          if (res.status === 401) {
            window.setTimeout(function () { window.location.href = '/admin/login'; }, 900);
          }
          throw new Error((json && json.message) || 'Session expired');
        }
        if (!res.ok || !json || json.ok === false) {
          throw new Error((json && json.message) || ('Request failed (' + res.status + ')'));
        }
        return json;
      });
    });
  }
  window.admApi = apiRequest;

  function formToObject(form) {
    var data = {};
    var fd = new FormData(form);
    fd.forEach(function (value, key) {
      if (key === '_token') return;
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        if (!Array.isArray(data[key])) data[key] = [data[key]];
        data[key].push(value);
      } else {
        data[key] = value;
      }
    });
    // Unchecked checkboxes belonging to the form are sent as false.
    $(form).find('input[type="checkbox"][name]').each(function () {
      var name = this.name;
      if (!Object.prototype.hasOwnProperty.call(data, name)) data[name] = false;
    });
    return data;
  }

  function setBusy(el, busy) {
    if (!el) return;
    if (busy) {
      el.dataset.admOriginal = el.innerHTML;
      el.disabled = true;
      el.classList.add('adm-busy');
    } else {
      el.disabled = false;
      el.classList.remove('adm-busy');
      if (el.dataset.admOriginal && !el.dataset.admKeepHtml) el.innerHTML = el.dataset.admOriginal;
    }
  }

  function handleResult(res, opts) {
    opts = opts || {};
    if (res && res.redirect) {
      flash((res && res.message) || 'Done', 'green');
      window.setTimeout(function () { window.location.href = res.redirect; }, 250);
      return;
    }
    if (res && res.message) {
      if (opts.reload) flash(res.message, 'green');
      else toast(res.message, 'green');
    }
    if (opts.reload) {
      window.setTimeout(function () { window.location.reload(); }, 300);
    } else if (opts.after) {
      opts.after(res);
    }
  }

  $(function () {
    // Materialize widgets.
    if ($.fn.sidenav) {
      $('.sidenav').sidenav({ edge: 'left' });
      $('.sidenav-trigger').sidenav();
    }
    if ($.fn.dropdown) {
      $('.dropdown-trigger').dropdown({ constrainWidth: false, coverTrigger: false, alignment: 'right' });
    }
    if ($.fn.modal) {
      $('.modal').modal({ dismissible: true, startingTop: '8%', endingTop: '8%' });
    }

    // Sidebar collapsible groups.
    $(document).on('click', '#slide-out .collapsible-header', function () {
      var $head = $(this);
      var $body = $head.next('.collapsible-body');
      var isOpen = $body.is(':visible');
      if (isOpen) {
        $body.stop(true, true).slideUp(160);
        $head.removeClass('active').find('.chev').text('expand_more');
      } else {
        $body.stop(true, true).slideDown(160);
        $head.addClass('active').find('.chev').text('expand_less');
      }
    });

    consumeFlash();

    // ---------------------------------------------------------- data-post
    $(document).on('click', '[data-post]', function (e) {
      e.preventDefault();
      var $el = $(this);
      if ($el.data('busy')) return;
      var url = $el.attr('data-post');
      if (!url) return;
      var confirmText = $el.attr('data-confirm');
      if (confirmText && !window.confirm(confirmText)) return;
      $el.data('busy', true);
      var afterReload = $el.attr('data-reload') !== 'false';
      apiRequest(url, { method: 'POST', body: {} })
        .then(function (res) { handleResult(res, { reload: afterReload }); })
        .catch(function (err) { toast(err.message, 'red'); })
        .then(function () { $el.removeData('busy'); });
    });

    // ------------------------------------------------------ data-api-form
    $(document).on('submit', 'form[data-api-form]', function (e) {
      e.preventDefault();
      var form = this;
      var $form = $(form);
      if ($form.data('busy')) return;
      var url = $form.attr('data-api-form');
      if (!url) return;
      var reload = $form.attr('data-reload') !== 'false';
      var modalReload = form.id === 'ua_form' || form.id === 'casino_result_form';
      var willReload = reload || modalReload;
      var submitter = $form.find('[type="submit"]').first();
      $form.data('busy', true);
      setBusy(submitter[0], true);
      apiRequest(url, { method: 'POST', body: formToObject(form) })
        .then(function (res) {
          if (res && res.redirect) {
            flash((res && res.message) || 'Saved', 'green');
            window.location.href = res.redirect;
            return;
          }
          if (res && res.message) {
            if (willReload) flash(res.message, 'green');
            else toast(res.message, 'green');
          }
          if (reload) {
            window.setTimeout(function () { window.location.reload(); }, 300);
            return;
          }
          // Per-form cleanups after success.
          if (form.id === 'ua_form') {
            var modal = M && M.Modal ? M.Modal.getInstance(document.getElementById('modal_user_action')) : null;
            if (modal) modal.close();
            window.setTimeout(function () { window.location.reload(); }, 300);
            return;
          }
          if (form.id === 'casino_result_form') {
            var cmodal = M && M.Modal ? M.Modal.getInstance(document.getElementById('casino_result_modal')) : null;
            if (cmodal) cmodal.close();
            window.setTimeout(function () { window.location.reload(); }, 300);
            return;
          }
          if (url.indexOf('/password') !== -1 || /\/users\/\d+\/password/.test(url)) {
            var pw = form.querySelector('input[type="password"]');
            $form.find('input[type="password"], input[name="current"]').val('');
            if (pw) pw.focus();
          }
        })
        .catch(function (err) { toast(err.message, 'red'); })
        .then(function () {
          $form.removeData('busy');
          setBusy(submitter[0], false);
        });
    });

    // --------------------------------------------------------- data-toggle
    $(document).on('change', '[data-toggle]', function () {
      var el = this;
      var url = el.getAttribute('data-toggle');
      var field = el.getAttribute('data-field');
      var value = !!el.checked;
      el.disabled = true;
      var body = { value: value };
      if (field) body.field = field;
      apiRequest(url, { method: 'POST', body: body })
        .then(function (res) {
          if (res && res.message) toast(res.message, 'green');
          el.disabled = false;
        })
        .catch(function (err) {
          el.checked = !value;
          el.disabled = false;
          toast(err.message, 'red');
        });
    });

    // ------------------------------------------------ user deposit/withdraw
    $(document).on('click', '[data-user-modal]', function () {
      var mode = this.getAttribute('data-user-modal');
      var userId = this.getAttribute('data-user');
      var username = this.getAttribute('data-username') || ('user #' + userId);
      var form = document.getElementById('ua_form');
      if (!form) return;
      var title = document.getElementById('ua_title');
      var desc = document.getElementById('ua_desc');
      var amount = document.getElementById('ua_amount');
      var isDeposit = mode === 'deposit';
      if (title) title.textContent = isDeposit ? 'Deposit to ' + username : 'Withdraw from ' + username;
      if (desc) desc.textContent = isDeposit
        ? 'Add funds to the user\'s balance and ledger (instant).'
        : 'Deduct funds from the user\'s available balance (instant).';
      if (amount) amount.value = '';
      form.setAttribute('data-api-form', '/admin/api/users/' + userId + '/' + (isDeposit ? 'deposit' : 'withdraw'));
      form.reset();
      if (amount) amount.value = '';
      var modalEl = document.getElementById('modal_user_action');
      if (modalEl && M && M.Modal) {
        var inst = M.Modal.getInstance(modalEl) || M.Modal.init(modalEl, { dismissible: true });
        inst.open();
      }
      window.setTimeout(function () { if (amount) amount.focus(); }, 150);
    });

    // ------------------------------------------------ casino result modal
    $(document).on('click', '[data-casino-result]', function () {
      var gameId = this.getAttribute('data-casino-result');
      var game = this.getAttribute('data-game') || 'Game';
      var modalEl = document.getElementById('casino_result_modal');
      if (!modalEl) return;
      var gameInput = document.getElementById('crm_game');
      var resultInput = document.getElementById('crm_result');
      var desc = document.getElementById('crm_desc');
      if (gameInput) gameInput.value = gameId;
      if (resultInput) resultInput.value = '';
      if (desc) desc.textContent = 'Enter the winning result for ' + game + '.';
      if (M && M.Modal) {
        var inst = M.Modal.getInstance(modalEl) || M.Modal.init(modalEl, { dismissible: true });
        inst.open();
      }
      window.setTimeout(function () { if (resultInput) resultInput.focus(); }, 150);
    });

    // ------------------------------------------------------- fancy position
    $(document).on('click', '[data-position]', function () {
      var parts = String(this.getAttribute('data-position') || '').split('|');
      var eventId = parts[0];
      var fancyId = parts[1];
      var modalEl = document.getElementById('fancy_run_position_modal');
      var content = document.getElementById('frp_content');
      if (!modalEl || !content) return;
      content.innerHTML = '<div class="center" style="padding:40px"><div class="preloader-wrapper active"><div class="spinner-layer spinner-blue-only"><div class="circle-clipper left"><div class="circle"></div></div><div class="gap-patch"><div class="circle"></div></div><div class="circle-clipper right"><div class="circle"></div></div></div></div></div>';
      var inst = M && M.Modal ? (M.Modal.getInstance(modalEl) || M.Modal.init(modalEl, { dismissible: true })) : null;
      if (inst) inst.open();
      apiRequest('/admin/api/fancy-position?event=' + encodeURIComponent(eventId) + '&fancy=' + encodeURIComponent(fancyId), { method: 'GET' })
        .then(function (res) {
          content.innerHTML = (res && res.html) || '<p style="padding:20px">No position data found.</p>';
          if (inst && inst.options) inst.options.endingTop = '8%';
          if (inst) inst.open();
        })
        .catch(function (err) {
          content.innerHTML = '<div style="padding:24px"><h4>Fancy Run Position</h4><p class="adm-muted">' + esc(err.message) + '</p></div>';
        });
    });

    // -------------------------------------------------- fancy odds save btn
    $(document).on('click', '[data-fancy-save]', function () {
      var btn = this;
      var row = btn.closest('tr');
      var eventId = btn.getAttribute('data-event');
      var fancyId = btn.getAttribute('data-fancy-save');
      if (!row || !eventId || !fancyId) return;
      var back = row.querySelector('.fancy-back');
      var lay = row.querySelector('.fancy-lay');
      var backVal = back ? Number(back.value) : NaN;
      var layVal = lay ? Number(lay.value) : NaN;
      if (!(backVal >= 1.01) || !(layVal >= 1.01)) {
        toast('Fancy odds must be at least 1.01', 'red');
        return;
      }
      btn.disabled = true;
      apiRequest('/admin/api/event/' + encodeURIComponent(eventId) + '/fancy/' + encodeURIComponent(fancyId), {
        method: 'POST', body: { back: backVal, lay: layVal }
      })
        .then(function (res) { toast((res && res.message) || 'Fancy odds updated', 'green'); })
        .catch(function (err) { toast(err.message, 'red'); })
        .then(function () { btn.disabled = false; });
    });

    // Close the mobile sidenav after tapping a navigation link.
    $(document).on('click', '#slide-out a[href^="/admin"]', function () {
      if (window.innerWidth <= 992 && $.fn.sidenav) {
        var inst = M && M.Sidenav ? M.Sidenav.getInstance(document.getElementById('slide-out')) : null;
        if (inst) inst.close();
      }
    });
  });
})(window.jQuery, window.M);
