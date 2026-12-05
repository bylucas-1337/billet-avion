(() => {
  const content = window.LUCAS_AIRLINES_CONTENT;
  const $ = (selector, root = document) => root.querySelector(selector);
  const wait = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

  const boardButton = $("#board-button");
  const brandLockup = $("#brand-lockup");
  const sequence = $("#flight-sequence");
  const sequenceLine = $("#sequence-line");
  const sequenceSubline = $("#sequence-subline");
  const beluga = $("#beluga");
  const contrailPath = $("#contrail-path");
  const clouds = Array.from(document.querySelectorAll(".cloud"));
  const contentPanel = $("#surprise-content");
  const footer = $("#hero-footer");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const flightFields = {
    passenger: content.passenger,
    ...content.ticket
  };
  let flightPromise = Promise.resolve();
  let galleryItems = [];
  let galleryIndex = 0;
  let lastFocusedElement = null;
  let touchStartX = 0;

  document.querySelectorAll("[data-field]").forEach((element) => {
    const value = flightFields[element.dataset.field];
    element.textContent = value === undefined ? "" : value;
  });
  $("#personal-message").textContent = content.personalMessage;

  function showSequenceLine(item) {
    sequenceLine.textContent = item.line;
    sequenceSubline.textContent = item.subline || "";
    sequence.classList.add("is-visible");
  }

  async function displaySequence() {
    boardButton.classList.add("is-hidden");
    brandLockup.classList.add("is-hidden");
    await wait(450);

    for (let index = 0; index < content.sequence.length; index += 1) {
      if (index > 0) {
        sequence.classList.remove("is-visible");
        await wait(350);
      }

      showSequenceLine(content.sequence[index]);
      if (index === 1 && !reducedMotion) {
        flightPromise = animateBeluga();
      }
      await wait(index === 0 ? 2150 : 2150);
    }

    sequence.classList.remove("is-visible");
    await Promise.all([wait(450), flightPromise]);
    sequenceLine.textContent = content.birthdayMessage;
    sequenceSubline.textContent = "";
    sequence.classList.add("is-visible");
    await wait(1800);
    footer.hidden = false;
    footer.classList.add("is-visible");
    contentPanel.hidden = false;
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
    const bounds = $(".hero").getBoundingClientRect();
    const width = bounds.width;
    const height = bounds.height;
    const planeWidth = Math.min(Math.max(width * .37, 190), 440);
    const planeHeight = planeWidth / 2;
    const start = { x: width + planeWidth * .6, y: height - planeHeight * .35 };
    const end = { x: -planeWidth * .6, y: height * .13 };
    const controlOne = { x: width * .83, y: height * .59 };
    const controlTwo = { x: width * .2, y: height * .16 };
    const points = [];
    const startTime = performance.now();
    const duration = 5800;
    let frameId = 0;

    beluga.classList.remove("is-landed");
    beluga.classList.add("is-flying");
    clouds.forEach((cloud) => cloud.classList.add("is-drifting"));

    return new Promise((resolve) => {
      function frame(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = progress * progress * (3 - 2 * progress);
        const x = bezierPoint(eased, start.x, controlOne.x, controlTwo.x, end.x);
        const y = bezierPoint(eased, start.y, controlOne.y, controlTwo.y, end.y);
        const dx = bezierTangent(eased, start.x, controlOne.x, controlTwo.x, end.x);
        const dy = bezierTangent(eased, start.y, controlOne.y, controlTwo.y, end.y);
        const angle = Math.atan2(dy, dx) * 180 / Math.PI - 180;
        const scale = .78 + Math.sin(progress * Math.PI) * .28;
        points.push([x, y]);

        beluga.style.transform = `translate3d(${x - planeWidth / 2}px, ${y - planeHeight / 2}px, 0) rotate(${angle}deg) scale(${scale})`;
        contrailPath.setAttribute("d", points.map((point, index) => `${index ? "L" : "M"}${point[0].toFixed(1)} ${point[1].toFixed(1)}`).join(" "));
        contrailPath.style.opacity = String(Math.max(0, 1 - progress * .72));
        clouds.forEach((cloud, index) => {
          cloud.style.transform = `translate3d(${-progress * (width * .38 + index * 36)}px, ${Math.sin(progress * Math.PI * 2 + index) * 9}px, 0) scale(${[1, .7, .55][index]})`;
        });

        if (progress < 1) {
          frameId = requestAnimationFrame(frame);
        } else {
          beluga.classList.remove("is-flying");
          beluga.classList.add("is-landed");
          clouds.forEach((cloud) => cloud.classList.remove("is-drifting"));
          window.setTimeout(() => {
            contrailPath.setAttribute("d", "");
            contrailPath.style.opacity = "";
          }, 500);
          resolve();
        }
      }

      frameId = requestAnimationFrame(frame);
      window.addEventListener("pagehide", () => cancelAnimationFrame(frameId), { once: true });
    });
  }

  boardButton.addEventListener("click", displaySequence, { once: true });
  $("#discover-button").addEventListener("click", () => {
    $("#ticket-heading").scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  });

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

  const pass = $("#boarding-pass");
  pass.addEventListener("pointermove", (event) => {
    const bounds = pass.getBoundingClientRect();
    const rotateY = ((event.clientX - bounds.left) / bounds.width - .5) * 5;
    const rotateX = (.5 - (event.clientY - bounds.top) / bounds.height) * 5;
    pass.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
  });
  pass.addEventListener("pointerleave", () => {
    pass.style.transform = "";
  });
  pass.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "mouse") pass.style.transform = "";
  });
  $("#ticket-stub").addEventListener("click", () => pass.classList.toggle("stub-detached"));

  const gallery = $("#photo-gallery");
  if (!content.photos.length) {
    const emptyState = document.createElement("p");
    emptyState.className = "gallery-empty";
    emptyState.textContent = "Ajoutez vos photos dans le dossier photos/ et indiquez leurs chemins dans content.js.";
    gallery.append(emptyState);
  } else {
    content.photos.forEach((photo, index) => {
      const card = document.createElement("figure");
      const image = document.createElement("img");
      const caption = document.createElement("figcaption");
      card.className = "photo-card";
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
    galleryIndex = index;
    lastFocusedElement = document.activeElement;
    updateLightbox();
    lightbox.hidden = false;
    $("#lightbox-close").focus();
    document.body.style.overflow = "hidden";
  }

  function updateLightbox() {
    const photo = galleryItems[galleryIndex];
    lightboxImage.src = photo.src;
    lightboxImage.alt = photo.caption || "";
    lightboxCaption.textContent = photo.caption || "";
  }

  function closeLightbox() {
    lightbox.hidden = true;
    lightboxImage.removeAttribute("src");
    document.body.style.overflow = "";
    if (lastFocusedElement) lastFocusedElement.focus();
  }

  function moveLightbox(direction) {
    galleryIndex = (galleryIndex + direction + galleryItems.length) % galleryItems.length;
    updateLightbox();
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
})();
