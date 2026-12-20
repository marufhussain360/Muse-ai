(function () {
  // =========================================================================
  // ১) Google Apps Script Web App URL (এখানে আপনার Deploy করা URL বসান)
  //    টেলিগ্রাম বট টোকেন কখনোই এই ফাইলে বসাবেন না — সেটি থাকবে শুধু Code.gs-এ!
  // =========================================================================
  var APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzjcnVLDVyt6c9a4pH4py7Yk7N6CO_9JGRLP7Ioulbxnm5iiYPJ5nGRhTkXAS3743ta3Q/exec';

  // =========================================================================
  // ২) YouTube ভিডিও লিংক বা ১১ অক্ষরের ভিডিও ID এখানে পরিবর্তন করতে পারবেন
  // =========================================================================
  var YOUTUBE_VIDEO_URL = 'https://www.youtube.com/watch?v=pBRlDSNXoK0';

  // =========================================================================
  // ৩) ব্র্যান্ড ও পেমেন্ট নম্বর কনফিগারেশন
  // =========================================================================
  var FLIKA_LOGO_SRC = 'assets/images/flika-logo.jpg';

  var PLANS = {
    '1b': {
      name: '১ বিলিয়ন টোকেন',
      priceNum: 150,
      priceLabel: '৳১৫০',
      cta: 'অর্ডার করুন — ১৫০ টাকা',
      hint: '১ বিলিয়ন টোকেনসহ মাত্র ১৫০ টাকা — প্রতিদিনের কাজের জন্য'
    },
    '5b': {
      name: '৫ বিলিয়ন টোকেন',
      priceNum: 300,
      priceLabel: '৳৩০০',
      cta: 'অর্ডার করুন — ৩০০ টাকা',
      hint: '৫ বিলিয়ন টোকেনসহ মাত্র ৩০০ টাকা — দীর্ঘসময় অটোনোমাস কাজের জন্য সেরা'
    }
  };

  var METHODS = {
    bkash: {
      bn: 'বিকাশ',
      en: 'bKash',
      dial: '*247#',
      number: '01812276755',
      color: '#E2136E',
      btnColor: '#C20F5E',
      logo: 'assets/images/bkash.webp'
    },
    nagad: {
      bn: 'নগদ',
      en: 'NAGAD',
      dial: '*167#',
      number: '01741515530',
      color: '#DE1E26',
      btnColor: '#BA0C2F',
      logo: 'assets/images/nagad.webp'
    },
    rocket: {
      bn: 'রকেট',
      en: 'Rocket',
      dial: '*322#',
      number: '01741515530',
      color: '#8B3FA8',
      btnColor: '#BA0C2F',
      logo: 'assets/images/rocket.webp'
    },
    upay: {
      bn: 'উপায়',
      en: 'Upay',
      dial: '*268#',
      number: '01741515530',
      color: '#00529B',
      btnColor: '#BA0C2F',
      logo: 'assets/images/upay.png'
    }
  };

  var selectedPlan = '1b';
  var selectedMethod = 'bkash';
  var lastReceipt = null;

  function toBnDigits(str) {
    var map = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return String(str).replace(/[0-9]/g, function (d) { return map[Number(d)]; });
  }

  function showToast(msg) {
    var el = document.getElementById('toastBanner');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    setTimeout(function () { el.classList.remove('show'); }, 2800);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function () {});
    } else {
      var ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
    }
  }

  function extractYouTubeId(url) {
    var m = String(url || '').match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/);
    if (m) return m[1];
    if (/^[A-Za-z0-9_-]{11}$/.test(String(url || '').trim())) return String(url).trim();
    return 'pBRlDSNXoK0';
  }

  // Send order to Google Apps Script (which saves to Google Sheet + forwards to Telegram Bot)
  async function sendOrderToAppsScript(orderData) {
    if (!APPS_SCRIPT_URL || APPS_SCRIPT_URL === 'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL') {
      return { sent: false, reason: 'not_configured' };
    }
    try {
      await fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(orderData)
      });
      return { sent: true };
    } catch (err) {
      return { sent: false, reason: 'network_error' };
    }
  }

  // YouTube Video Player Facade
  var videoFrame = document.getElementById('videoFrame');
  var videoPlayBtn = document.getElementById('videoPlayBtn');
  if (videoPlayBtn) {
    videoPlayBtn.addEventListener('click', function () {
      var ytId = extractYouTubeId(YOUTUBE_VIDEO_URL);
      videoFrame.innerHTML =
        '<iframe src="https://www.youtube-nocookie.com/embed/' + ytId + '?autoplay=1&rel=0&playsinline=1" ' +
        'title="Muse AI Demo Video" ' +
        'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" ' +
        'allowfullscreen></iframe>';
    });
  }

  // Plan Selection (Default 150 Tk)
  var planCards = document.querySelectorAll('.pv-card');
  var stickyLabel = document.getElementById('stickyCtaLabel');
  var planHint = document.getElementById('planHint');

  function updatePlanUI(planId) {
    selectedPlan = planId;
    var p = PLANS[planId];
    planCards.forEach(function (card) {
      var isSelected = card.getAttribute('data-plan') === planId;
      card.classList.toggle('on', isSelected);
      card.setAttribute('aria-checked', isSelected ? 'true' : 'false');
      var radio = card.querySelector('.pv-radio');
      if (radio) {
        radio.innerHTML = isSelected ? '<i class="fa-solid fa-check"></i>' : '';
      }
    });
    stickyLabel.textContent = p.cta;
    planHint.className = 'pv-line pv-line-good';
    planHint.innerHTML = '<i class="fa-solid fa-circle-check" aria-hidden="true"></i> ' + p.hint;
  }

  planCards.forEach(function (card) {
    card.addEventListener('click', function () {
      updatePlanUI(card.getAttribute('data-plan'));
    });
  });

  // Countdown Timer
  var deadline = Date.now() + (2 * 86400 + 14 * 3600 + 35 * 60 + 48) * 1000;
  function tickCountdown() {
    var diff = Math.max(0, Math.floor((deadline - Date.now()) / 1000));
    var d = Math.floor(diff / 86400);
    var h = Math.floor((diff % 86400) / 3600);
    var m = Math.floor((diff % 3600) / 60);
    var s = diff % 60;
    document.getElementById('cdDays').textContent = toBnDigits(String(d).padStart(2, '0'));
    document.getElementById('cdHours').textContent = toBnDigits(String(h).padStart(2, '0'));
    document.getElementById('cdMins').textContent = toBnDigits(String(m).padStart(2, '0'));
    document.getElementById('cdSecs').textContent = toBnDigits(String(s).padStart(2, '0'));
  }
  tickCountdown();
  setInterval(tickCountdown, 1000);

  // Sticky CTA scroll
  document.getElementById('stickyCtaBtn').addEventListener('click', function () {
    var paySec = document.getElementById('vw-payment');
    if (paySec) paySec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Lead Validation & Payment Modal
  var nameInput = document.getElementById('lead-name');
  var phoneInput = document.getElementById('lead-phone');
  var errName = document.getElementById('errName');
  var errPhone = document.getElementById('errPhone');
  var payOverlay = document.getElementById('payOverlay');
  var tyOverlay = document.getElementById('tyOverlay');

  function validateLead() {
    var ok = true;
    var nameVal = (nameInput.value || '').trim();
    var phoneVal = (phoneInput.value || '').replace(/\D/g, '');
    if (!nameVal) {
      nameInput.classList.add('invalid');
      errName.style.display = 'block';
      ok = false;
    } else {
      nameInput.classList.remove('invalid');
      errName.style.display = 'none';
    }
    if (!/^01[3-9]\d{8}$/.test(phoneVal)) {
      phoneInput.classList.add('invalid');
      errPhone.style.display = 'block';
      ok = false;
    } else {
      phoneInput.classList.remove('invalid');
      errPhone.style.display = 'none';
    }
    return ok;
  }

  nameInput.addEventListener('input', function () {
    nameInput.classList.remove('invalid');
    errName.style.display = 'none';
  });
  phoneInput.addEventListener('input', function () {
    phoneInput.classList.remove('invalid');
    errPhone.style.display = 'none';
  });

  function openPaymentModal(methodKey) {
    selectedMethod = methodKey;
    var m = METHODS[methodKey];
    var p = PLANS[selectedPlan];

    document.getElementById('gwBrandLogo').src = m.logo;
    document.getElementById('gwBrandLogo').alt = m.bn;
    document.getElementById('gwAmountText').textContent = '৳ ' + p.priceNum;
    document.getElementById('gwColoredBox').style.setProperty('--gw-color', m.color);
    document.getElementById('payVerifyBtn').style.background = m.btnColor;
    document.getElementById('payTrxInput').value = '';
    document.getElementById('payModalError').style.display = 'none';

    var stepsHtml =
      '<li>' + m.dial + ' ডায়াল করে আপনার ' + m.en + ' মোবাইল মেনুতে যান অথবা ' + m.en + ' অ্যাপে যান।</li>' +
      '<li>Send Money -এ ক্লিক করুন।</li>' +
      '<li>এই নম্বরে টাকা পাঠান। <span class="gw-highlight">' + m.number + '</span><br>' +
        '<button type="button" class="gw-copy-btn" id="gwCopyNumBtn"><i class="fa-regular fa-copy"></i> কপি</button></li>' +
      '<li>টাকার পরিমাণঃ <span class="gw-highlight">' + p.priceNum + '</span> ' +
        '<button type="button" class="gw-copy-btn" id="gwCopyAmtBtn" style="margin-top:0;margin-left:6px;"><i class="fa-regular fa-copy"></i> কপি</button></li>' +
      '<li>নিশ্চিত করে এখন আপনার ' + m.en + ' মোবাইল মেনু PIN লিখুন।</li>' +
      '<li>টাকা পাঠান এবং ট্রানজ্যাকশন আইডি কপি করুন।</li>' +
      '<li>ট্রানজ্যাকশন আইডি লিখে ভেরিফাই চাপুন।</li>';
    document.getElementById('gwStepsList').innerHTML = stepsHtml;

    var cpBtn = document.getElementById('gwCopyNumBtn');
    if (cpBtn) {
      cpBtn.addEventListener('click', function () {
        copyText(m.number);
        cpBtn.innerHTML = '<i class="fa-solid fa-check"></i> কপি হয়েছে';
        showToast('নম্বর কপি হয়েছে: ' + m.number);
        setTimeout(function () {
          cpBtn.innerHTML = '<i class="fa-regular fa-copy"></i> কপি';
        }, 2000);
      });
    }

    function bindAmountCopy(btnEl) {
      if (!btnEl) return;
      btnEl.onclick = function () {
        copyText(String(p.priceNum));
        btnEl.innerHTML = '<i class="fa-solid fa-check"></i> কপি হয়েছে';
        showToast('টাকার পরিমাণ কপি হয়েছে: ' + p.priceNum);
        setTimeout(function () {
          btnEl.innerHTML = '<i class="fa-regular fa-copy"></i> কপি';
        }, 2000);
      };
    }
    bindAmountCopy(document.getElementById('gwCopyAmtBtn'));
    bindAmountCopy(document.getElementById('gwCopyAmtTopBtn'));

    payOverlay.style.display = 'flex';
  }

  function selectMethodCard(methodKey) {
    selectedMethod = methodKey;
    document.querySelectorAll('.pay-method-card').forEach(function (card) {
      var isSel = card.getAttribute('data-method') === methodKey;
      card.classList.toggle('selected', isSel);
      var existingChk = card.querySelector('.pay-method-check');
      if (isSel && !existingChk) {
        var chk = document.createElement('span');
        chk.className = 'pay-method-check';
        chk.innerHTML = '<i class="fa-solid fa-check"></i>';
        card.insertBefore(chk, card.firstChild);
      } else if (!isSel && existingChk) {
        existingChk.remove();
      }
    });
  }

  document.querySelectorAll('.pay-method-card').forEach(function (btn) {
    btn.addEventListener('click', function () {
      selectMethodCard(btn.getAttribute('data-method'));
    });
  });

  document.getElementById('orderNowBtn').addEventListener('click', function () {
    if (!validateLead()) {
      if (nameInput.classList.contains('invalid')) {
        nameInput.focus();
        nameInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        phoneInput.focus();
        phoneInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      showToast('অনুগ্রহ করে আপনার নাম ও সঠিক ফোন নাম্বার দিন');
      return;
    }
    openPaymentModal(selectedMethod);
  });

  function closeGateway() {
    payOverlay.style.display = 'none';
  }
  document.getElementById('payCloseBtn').addEventListener('click', closeGateway);
  document.getElementById('gwBackBtn').addEventListener('click', closeGateway);

  // Verify button -> Submit to Google Apps Script -> Show Thank You Receipt Page
  var verifyBtn = document.getElementById('payVerifyBtn');
  verifyBtn.addEventListener('click', async function () {
    var trx = (document.getElementById('payTrxInput').value || '').trim();
    var errEl = document.getElementById('payModalError');
    if (!trx || trx.length < 4) {
      errEl.style.display = 'flex';
      return;
    }
    errEl.style.display = 'none';

    verifyBtn.disabled = true;
    verifyBtn.textContent = 'জমা হচ্ছে...';

    var p = PLANS[selectedPlan];
    var m = METHODS[selectedMethod];
    var orderId = 'FLK-' + String(Math.floor(100000 + Math.random() * 900000));
    var nowStr = new Date().toLocaleString('bn-BD', { dateStyle: 'medium', timeStyle: 'short' });

    lastReceipt = {
      orderId: orderId,
      name: (nameInput.value || '').trim(),
      phone: (phoneInput.value || '').trim(),
      plan: p.name,
      method: m.bn,
      methodNumber: m.number,
      trx: trx.toUpperCase(),
      amountNum: p.priceNum,
      amount: p.priceLabel,
      date: nowStr
    };

    await sendOrderToAppsScript(lastReceipt);

    verifyBtn.disabled = false;
    verifyBtn.textContent = 'ভেরিফাই';
    payOverlay.style.display = 'none';

    document.getElementById('rcOrderId').textContent = lastReceipt.orderId;
    document.getElementById('rcName').textContent = lastReceipt.name;
    document.getElementById('rcPhone').textContent = lastReceipt.phone;
    document.getElementById('rcPlan').textContent = lastReceipt.plan;
    document.getElementById('rcMethod').textContent = lastReceipt.method;
    document.getElementById('rcTrx').textContent = lastReceipt.trx;
    document.getElementById('rcDate').textContent = lastReceipt.date;
    document.getElementById('rcAmount').textContent = lastReceipt.amount;

    tyOverlay.style.display = 'flex';
  });

  document.getElementById('tyHomeBtn').addEventListener('click', function () {
    tyOverlay.style.display = 'none';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Download Receipt as JPG Image using Canvas
  document.getElementById('downloadReceiptBtn').addEventListener('click', function () {
    if (!lastReceipt) return;
    var canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 1040;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = '#f4f7fb';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#cbd5e1';
    for (var x = 20; x < canvas.width; x += 28) {
      for (var y = 20; y < canvas.height; y += 28) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(60, 60, 680, 920, 32);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.roundRect(60, 60, 680, 210, [32, 32, 0, 0]);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 38px sans-serif';
    ctx.fillText('ধন্যবাদ! অর্ডার সফল হয়েছে', 400, 165);
    ctx.font = '22px sans-serif';
    ctx.fillText('Flika Soft • Muse AI অফিসিয়াল পেমেন্ট রিসিট', 400, 215);

    ctx.strokeStyle = '#cbd5e1';
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(95, 295);
    ctx.lineTo(705, 295);
    ctx.stroke();
    ctx.setLineDash([]);

    function finishCanvas() {
      var rows = [
        ['অর্ডার আইডি', lastReceipt.orderId],
        ['গ্রাহকের নাম', lastReceipt.name],
        ['ফোন নম্বর', lastReceipt.phone],
        ['প্যাকেজ', lastReceipt.plan],
        ['পেমেন্ট মেথড', lastReceipt.method],
        ['ট্রানজেকশন আইডি', lastReceipt.trx],
        ['তারিখ ও সময়', lastReceipt.date]
      ];
      var ry = 420;
      ctx.font = '24px sans-serif';
      rows.forEach(function (r) {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#64748b';
        ctx.fillText(r[0], 105, ry);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(r[1], 695, ry);
        ry += 62;
      });

      ctx.fillStyle = '#ecfdf5';
      ctx.beginPath();
      ctx.roundRect(100, 855, 600, 82, 18);
      ctx.fill();
      ctx.strokeStyle = '#6ee7b7';
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#065f46';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('মোট পরিশোধ', 130, 905);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#047857';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(lastReceipt.amount, 670, 908);

      var link = document.createElement('a');
      link.download = 'flika-soft-receipt-' + lastReceipt.orderId + '.jpg';
      link.href = canvas.toDataURL('image/jpeg', 0.95);
      link.click();
      showToast('রিসিট JPG হিসেবে সেভ হয়েছে!');
    }

    var logoImg = new Image();
    logoImg.onload = function () {
      ctx.save();
      ctx.beginPath();
      ctx.arc(135, 345, 28, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(logoImg, 107, 317, 56, 56);
      ctx.restore();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('Flika Soft', 180, 355);
      finishCanvas();
    };
    logoImg.onerror = function () {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('Flika Soft', 105, 355);
      finishCanvas();
    };
    logoImg.src = FLIKA_LOGO_SRC;
  });
})();
