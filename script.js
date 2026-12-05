(() => {
  const content = window.LUCAS_AIRLINES_CONTENT;
  const $ = (selector, root = document) => root.querySelector(selector);
  const wait = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hero = $(".hero");
  const brandLockup = $("#brand-lockup");
  const brandName = $("#brand-name");
  const boardButton = $("#board-button");
  const soundButton = $("#sound-button");
  const sequence = $("#flight-sequence");
  const sequenceLine = $("#sequence-line");
  const sequenceSubline = $("#sequence-subline");
  const sequenceAnnouncer = $("#sequence-announcer");
  const beluga = $("#beluga");
  const clouds = Array.from(document.querySelectorAll(".cloud"));
  const cloudWash = $("#cloud-wash");
  const contentPanel = $("#surprise-content");
  const footer = $("#hero-footer");
  const pass = $("#boarding-pass");
  const reflection = $("#ticket-reflection");
  let audioContext = null;
  let soundEnabled = false;
  let flightPromise = Promise.resolve();
  let galleryItems = [];
  let galleryIndex = 0;
  let lastFocusedElement = null;
  let lightboxTimer = 0;
  let touchStartX = 0;
  let parallaxFrame = 0;
  let scrollFrame = 0;
  let pointerPosition = null;
  let orientationEnabled = false;

  function setTextFields() {
    const fields = { passenger: content.passenger, ...content.ticket };
    document.querySelectorAll("[data-field]").forEach((element) => {
      const value = fields[element.dataset.field];
      element.textContent = value === undefined ? "" : value;
    });
  }

  function renderPersonalMessage() {
    const message = $("#personal-message");
    const lines = content.personalMessage.split(/\r?\n/);
    const signatureIndex = lines.reduce((lastIndex, line, index) => line.trim() ? index : lastIndex, -1);
    let revealIndex = 0;

    lines.forEach((line, index) => {
      if (!line.trim()) {
        const gap = document.createElement("span");
        gap.className = "message-gap";
        gap.setAttribute("aria-hidden", "true");
        message.append(gap);
        return;
      }

      const messageLine = document.createElement("span");
      messageLine.className = "message-line";
      messageLine.style.setProperty("--line-delay", `${revealIndex * .18}s`);
      if (index === signatureIndex) {
        messageLine.classList.add("signature-line");
        const signature = document.createElement("span");
        signature.className = "signature-ink";
        signature.textContent = line;
        messageLine.append(signature);
      } else {
        messageLine.textContent = line;
      }
      message.append(messageLine);
      revealIndex += 1;
    });
  }

  function animateBrand() {
    const name = "LUCAS AIRLINES";
    const midpoint = (name.length - 1) / 2;
    Array.from(name).forEach((character, index) => {
      const letter = document.createElement("span");
      letter.className = "brand-letter";
      letter.textContent = character === " " ? "\u00a0" : character;
      letter.style.setProperty("--spread", `${(midpoint - index) * 5}px`);
      letter.style.setProperty("--letter-delay", `${1.15 + index * 0.055}s`);
      brandName.append(letter);
    });
    if (!reducedMotion) {
      requestAnimationFrame(() => brandLockup.classList.add("is-revealing"));
    } else {
      brandLockup.classList.add("is-static");
    }
  }

  function playCabinChime() {
    if (!soundEnabled || !audioContext) return;
    const now = audioContext.currentTime;
    [880, 1320].forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const start = now + index * .13;
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.exponentialRampToValueAtTime(.065, start + .025);
      gain.gain.exponentialRampToValueAtTime(.0001, start + .72);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(start);
      oscillator.stop(start + .75);
    });
  }

  function startEngineSound() {
    if (!soundEnabled || !audioContext) return;
    const oscillator = audioContext.createOscillator();
    const lowPass = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime;
    oscillator.type = "sawtooth";
    oscillator.frequency.setValueAtTime(42, now);
    oscillator.frequency.exponentialRampToValueAtTime(104, now + 5.2);
    lowPass.type = "lowpass";
    lowPass.frequency.value = 185;
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(.026, now + 1.4);
    gain.gain.setValueAtTime(.026, now + 4.7);
    gain.gain.exponentialRampToValueAtTime(.0001, now + 5.75);
    oscillator.connect(lowPass);
    lowPass.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 5.8);
  }

  async function toggleSound() {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      soundButton.hidden = true;
      return;
    }

    if (soundEnabled) {
      soundEnabled = false;
      soundButton.textContent = "Son désactivé";
      soundButton.setAttribute("aria-label", "Activer les sons");
      soundButton.setAttribute("aria-pressed", "false");
      if (audioContext) {
        await audioContext.close();
        audioContext = null;
      }
      return;
    }

    audioContext = new AudioContextConstructor();
    try {
      await audioContext.resume();
      soundEnabled = true;
      soundButton.textContent = "Son activé";
      soundButton.setAttribute("aria-label", "Désactiver les sons");
      soundButton.setAttribute("aria-pressed", "true");
    } catch (error) {
      await audioContext.close();
      audioContext = null;
      soundButton.textContent = "Son indisponible";
      soundButton.setAttribute("aria-label", "Le son n'a pas pu être activé");
      console.error("Impossible d'activer les sons du vol.", error);
    }
  }

  function makeFlapText(target, text, delay = 0) {
    target.replaceChildren();
    target.classList.remove("soft-copy-host");
    Array.from(text).forEach((character, index) => {
      const flap = document.createElement("span");
      flap.className = "flap-letter";
      flap.textContent = character === " " ? "\u00a0" : character;
      flap.style.setProperty("--flap-delay", `${delay + index * .022}s`);
      target.append(flap);
    });
  }

  function makeSoftText(target, text) {
    target.replaceChildren();
    target.classList.add("soft-copy-host");
    const clearText = document.createElement("span");
    const blurredText = document.createElement("span");
    clearText.className = "soft-clear";
    blurredText.className = "soft-blur";
    clearText.setAttribute("aria-hidden", "true");
    blurredText.setAttribute("aria-hidden", "true");
    clearText.textContent = text;
    blurredText.textContent = text;
    target.append(clearText, blurredText);
  }

  function showSequenceLine(item, index) {
    sequence.classList.remove("split-flap", "soft-entrance");
    sequenceAnnouncer.textContent = item.subline ? `${item.line} ${item.subline}` : item.line;
    if (index === 1) {
      sequence.classList.add("split-flap");
      makeFlapText(sequenceLine, item.line);
      makeFlapText(sequenceSubline, item.subline || "", .3);
    } else {
      sequence.classList.add("soft-entrance");
      makeSoftText(sequenceLine, item.line);
      makeSoftText(sequenceSubline, item.subline || "");
    }
    sequence.classList.add("is-visible");
  }

  async function displaySequence() {
    boardButton.classList.add("is-hidden");
    brandLockup.classList.add("is-collapsed");
    hero.classList.add("is-boarding");
    if (navigator.vibrate) navigator.vibrate(14);
    playCabinChime();
    await wait(520);

    for (let index = 0; index < content.sequence.length; index += 1) {
      if (index > 0) {
        sequence.classList.remove("is-visible");
        await wait(reducedMotion ? 30 : 300);
      }
      showSequenceLine(content.sequence[index], index);
      if (index === 1 && !reducedMotion) {
        startEngineSound();
        flightPromise = animateBeluga();
      }
      await wait(2200);
    }

    sequence.classList.remove("is-visible");
    await Promise.all([wait(reducedMotion ? 30 : 420), flightPromise]);
    sequence.classList.remove("split-flap", "soft-entrance");
    makeSoftText(sequenceLine, content.birthdayMessage);
    makeSoftText(sequenceSubline, "");
    sequenceAnnouncer.textContent = content.birthdayMessage;
    sequence.classList.add("soft-entrance", "is-visible");
    await wait(700);
    if (!reducedMotion) {
      cloudWash.classList.add("is-active");
      await wait(1420);
      cloudWash.classList.remove("is-active");
    }
    footer.hidden = false;
    footer.classList.add("is-visible");
    contentPanel.hidden = false;
    observeReveals();
    if (!reducedMotion) requestScrollParallax();
  }

  function bezierPoint(t, start, controlOne, controlTwo, end) {
    const inverse = 1 - t;
    return inverse * inverse * inverse * start
      + 3 * inverse * inverse * t * controlOne
      + 3 * inverse * t * t * controlTwo
      + t * t * t * end;
  }

  function bezierTangent(t, start, controlOne, controlTwo, end) {
    const inverse = 1 - t;
    return 3 * inverse * inverse * (controlOne - start)
      + 6 * inverse * t * (controlTwo - controlOne)
      + 3 * t * t * (end - controlTwo);
  }

  function animateBeluga() {
    const bounds = hero.getBoundingClientRect();
    const width = bounds.width;
    const height = bounds.height;
    const planeWidth = Math.min(Math.max(width * .43, 230), 560);
    const planeHeight = planeWidth / 2;
    const start = { x: width + planeWidth * .58, y: height - planeHeight * .3 };
    const end = { x: -planeWidth * .58, y: height * .12 };
    const controlOne = { x: width * .81, y: height * .61 };
    const controlTwo = { x: width * .17, y: height * .16 };
    const startTime = performance.now();
    const duration = 5800;
    let frameId = 0;

    beluga.classList.remove("is-landed");
    beluga.classList.add("is-flying");
    clouds.forEach((cloud) => cloud.classList.add("is-drifting"));
    window.setTimeout(() => hero.classList.add("camera-shake"), 2450);
    window.setTimeout(() => hero.classList.remove("camera-shake"), 3400);
    window.setTimeout(() => $("#exit-flash").classList.add("is-active"), duration - 320);
    window.setTimeout(() => $("#exit-flash").classList.remove("is-active"), duration + 180);

    return new Promise((resolve) => {
      function frame(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = progress * progress * (3 - 2 * progress);
        const x = bezierPoint(eased, start.x, controlOne.x, controlTwo.x, end.x);
        const y = bezierPoint(eased, start.y, controlOne.y, controlTwo.y, end.y);
        const dx = bezierTangent(eased, start.x, controlOne.x, controlTwo.x, end.x);
        const dy = bezierTangent(eased, start.y, controlOne.y, controlTwo.y, end.y);
        const angle = Math.atan2(dy, dx) * 180 / Math.PI - 180;
        const scale = .82 + Math.sin(progress * Math.PI) * .28;

        beluga.style.transform = `translate3d(${x - planeWidth / 2}px, ${y - planeHeight / 2}px, 0) rotate(${angle}deg) scale(${scale})`;
        clouds.forEach((cloud, index) => {
          const drift = [0.18, 0.3, 0.42][index];
          const bob = Math.sin(progress * Math.PI * 2 + index) * 8;
          cloud.style.transform = `translate3d(${-progress * width * drift}px, ${bob}px, 0)`;
        });

        if (progress < 1) {
          frameId = requestAnimationFrame(frame);
        } else {
          beluga.classList.remove("is-flying");
          beluga.classList.add("is-landed");
          clouds.forEach((cloud) => cloud.classList.remove("is-drifting"));
          resolve();
        }
      }

      frameId = requestAnimationFrame(frame);
      window.addEventListener("pagehide", () => cancelAnimationFrame(frameId), { once: true });
    });
  }

  function applyTicketTilt(rotateX, rotateY, x, y) {
    pass.style.transform = `perspective(1100px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    reflection.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    reflection.style.opacity = ".72";
  }

  function resetTicketTilt() {
    if (orientationEnabled) return;
    pass.style.transform = "";
    reflection.style.opacity = "0";
  }

  function enableOrientation() {
    window.addEventListener("deviceorientation", (event) => {
      if (event.beta === null || event.gamma === null) return;
      const beta = Math.max(-12, Math.min(12, event.beta - 35));
      const gamma = Math.max(-12, Math.min(12, event.gamma));
      const bounds = pass.getBoundingClientRect();
      applyTicketTilt(-beta * .28, gamma * .3, bounds.width * (.5 + gamma / 35), bounds.height * (.5 + beta / 35));
    }, { passive: true });
    orientationEnabled = true;
    $("#orientation-button").hidden = true;
    $("#orientation-status").textContent = "Inclinaison activée.";
  }

  async function requestOrientation() {
    try {
      const DeviceOrientation = window.DeviceOrientationEvent;
      if (DeviceOrientation && typeof DeviceOrientation.requestPermission === "function") {
        const permission = await DeviceOrientation.requestPermission();
        if (permission !== "granted") {
          $("#orientation-status").textContent = "Accès à l'inclinaison refusé. Le reflet tactile reste disponible.";
          return;
        }
      }
      enableOrientation();
    } catch (error) {
      $("#orientation-status").textContent = "L'inclinaison n'a pas pu être activée. Le reflet tactile reste disponible.";
      console.error("Impossible d'activer l'inclinaison du billet.", error);
    }
  }

  function makeGallery() {
    const gallery = $("#photo-gallery");
    if (!content.photos.length) {
      const emptyState = document.createElement("p");
      emptyState.className = "gallery-empty";
      emptyState.textContent = "Ajoutez vos photos dans le dossier photos/ et indiquez leurs chemins dans content.js.";
      gallery.append(emptyState);
      return;
    }

    content.photos.forEach((photo, index) => {
      const card = document.createElement("figure");
      const image = document.createElement("img");
      const caption = document.createElement("figcaption");
      card.className = "photo-card reveal-card";
      card.style.setProperty("--card-index", String(index % 6));
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `Ouvrir la photo ${index + 1} : ${photo.caption || "sans légende"}`);
      image.src = photo.src;
      image.alt = photo.caption || "";
      image.loading = "lazy";
      image.decoding = "async";
      caption.textContent = photo.caption || "";
      card.append(image, caption);
      card.addEventListener("click", () => openLightbox(index));
      card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openLightbox(index);
        }
      });
      gallery.append(card);
      galleryItems.push(photo);
    });
  }

  const lightbox = $("#lightbox");
  const lightboxImage = $("#lightbox-image");
  const lightboxCaption = $("#lightbox-caption");

  function openLightbox(index) {
    window.clearTimeout(lightboxTimer);
    galleryIndex = index;
    lastFocusedElement = document.activeElement;
    updateLightbox();
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => lightbox.classList.add("is-open"));
    $("#lightbox-close").focus();
  }

  function updateLightbox() {
    const photo = galleryItems[galleryIndex];
    lightboxImage.src = photo.src;
    lightboxImage.alt = photo.caption || "";
    lightboxCaption.textContent = photo.caption || "";
  }

  function closeLightbox() {
    lightbox.classList.remove("is-open");
    document.body.style.overflow = "";
    if (lastFocusedElement) lastFocusedElement.focus();
    lightboxTimer = window.setTimeout(() => {
      lightbox.hidden = true;
      lightboxImage.removeAttribute("src");
    }, reducedMotion ? 0 : 360);
  }

  function moveLightbox(direction) {
    galleryIndex = (galleryIndex + direction + galleryItems.length) % galleryItems.length;
    updateLightbox();
  }

  function observeReveals() {
    const sections = Array.from(document.querySelectorAll(".content-section"));
    const cards = Array.from(document.querySelectorAll(".reveal-card"));
    if (reducedMotion || !("IntersectionObserver" in window)) {
      sections.forEach((section) => section.classList.add("is-revealed"));
      cards.forEach((card) => card.classList.add("is-revealed"));
      return;
    }

    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-revealed");
        currentObserver.unobserve(entry.target);
      });
    }, { threshold: .12, rootMargin: "0px 0px -35px 0px" });
    sections.concat(cards).forEach((element) => observer.observe(element));
  }

  function requestScrollParallax() {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      const viewportCenter = window.innerHeight * .55;
      document.querySelectorAll(".photo-card img").forEach((image) => {
        const bounds = image.getBoundingClientRect();
        if (bounds.bottom < -20 || bounds.top > window.innerHeight + 20) return;
        const offset = Math.max(-7, Math.min(7, (bounds.top + bounds.height / 2 - viewportCenter) * -.018));
        image.style.transform = `translate3d(0, ${offset}px, 0) scale(1.035)`;
      });
      scrollFrame = 0;
    });
  }

  setTextFields();
  renderPersonalMessage();
  animateBrand();
  makeGallery();

  if ("DeviceOrientationEvent" in window) {
    $("#orientation-button").hidden = false;
    $("#orientation-button").addEventListener("click", requestOrientation);
  }

  boardButton.addEventListener("click", displaySequence, { once: true });
  soundButton.addEventListener("click", toggleSound);
  $("#discover-button").addEventListener("click", () => {
    $("#ticket-heading").scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  });
  $("#ticket-stub").addEventListener("click", () => {
    pass.classList.toggle("stub-detached");
    if (navigator.vibrate) navigator.vibrate(18);
  });
  pass.addEventListener("pointermove", (event) => {
    const bounds = pass.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const rotateY = (x / bounds.width - .5) * 5;
    const rotateX = (.5 - y / bounds.height) * 5;
    applyTicketTilt(rotateX, rotateY, x, y);
  });
  pass.addEventListener("pointerleave", resetTicketTilt);
  pass.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "mouse") resetTicketTilt();
  });

  const orientationButton = $("#orientation-button");
  if (!("DeviceOrientationEvent" in window)) orientationButton.hidden = true;

  const fullscreenButton = $("#fullscreen-button");
  if (!document.documentElement.requestFullscreen || !document.exitFullscreen) {
    fullscreenButton.hidden = true;
  } else {
    fullscreenButton.addEventListener("click", async () => {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    });
    document.addEventListener("fullscreenchange", () => {
      fullscreenButton.setAttribute("aria-label", document.fullscreenElement ? "Quitter le plein écran" : "Passer en plein écran");
      fullscreenButton.title = document.fullscreenElement ? "Quitter le plein écran" : "Plein écran";
    });
  }

  $("#lightbox-close").addEventListener("click", closeLightbox);
  $("#lightbox-prev").addEventListener("click", () => moveLightbox(-1));
  $("#lightbox-next").addEventListener("click", () => moveLightbox(1));
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });
  lightbox.addEventListener("pointerdown", (event) => {
    touchStartX = event.clientX;
  });
  lightbox.addEventListener("pointerup", (event) => {
    const distance = event.clientX - touchStartX;
    if (Math.abs(distance) > 55) moveLightbox(distance > 0 ? -1 : 1);
  });
  document.addEventListener("keydown", (event) => {
    if (lightbox.hidden) return;
    if (event.key === "Escape") closeLightbox();
    if (event.key === "ArrowLeft") moveLightbox(-1);
    if (event.key === "ArrowRight") moveLightbox(1);
  });

  if (!reducedMotion) {
    const worldMap = $("#world-map");
    hero.addEventListener("pointermove", (event) => {
      const bounds = hero.getBoundingClientRect();
      pointerPosition = {
        x: ((event.clientX - bounds.left) / bounds.width - .5) * -10,
        y: ((event.clientY - bounds.top) / bounds.height - .5) * -8
      };
      if (parallaxFrame) return;
      parallaxFrame = requestAnimationFrame(() => {
        worldMap.style.transform = `translate3d(${pointerPosition.x}px, ${pointerPosition.y}px, 0)`;
        parallaxFrame = 0;
      });
    }, { passive: true });
    hero.addEventListener("pointerleave", () => {
      worldMap.style.transform = "";
      pointerPosition = null;
    }, { passive: true });
    window.addEventListener("scroll", requestScrollParallax, { passive: true });
  }
})();
