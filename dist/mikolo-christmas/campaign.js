(() => {
  const prefersMotion = window.matchMedia("(prefers-reduced-motion: no-preference)");
  const root = document.documentElement;

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px -16px", threshold: 0.04 });

    for (const element of document.querySelectorAll("[data-reveal]")) {
      revealObserver.observe(element);
    }
    root.classList.add("reveal-ready");
  }

  const gallery = document.querySelector(".family-review");
  const galleryToggle = gallery.querySelector("[data-gallery-toggle]");
  gallery.dataset.galleryEnabled = "";
  galleryToggle.hidden = false;
  galleryToggle.addEventListener("click", () => {
    const paused = gallery.toggleAttribute("data-paused");
    galleryToggle.setAttribute("aria-label", paused ? "Play photo animation" : "Pause photo animation");
  });

  if ("IntersectionObserver" in window) {
    const viewport = gallery.querySelector(".family-review__viewport");
    const galleryObserver = new IntersectionObserver(([entry]) => {
      gallery.toggleAttribute("data-offscreen", !entry.isIntersecting);
    });
    galleryObserver.observe(viewport);
  }


  function createTierParticles(tree, stages, motion) {
    const canvas = tree.querySelector(".tier-tree__particles");
    const context = canvas.getContext("2d");
    if (!context || !("IntersectionObserver" in window)) return () => {};

    const width = 765.867;
    const height = 574.206;
    const fallDistance = height + 64;
    const clampUnit = value => Math.min(1, Math.max(0, value));
    const bands = stages.map(stage => {
      const property = name => Number.parseFloat(stage.style.getPropertyValue("--tier-" + name));
      const left = property("left");
      const top = property("top");
      const span = property("width");
      const inset = span * property("inset") / 100;
      const bottom = top + (property("height") || 118.561);
      const path = new Path2D();
      path.moveTo(left + inset, top);
      path.lineTo(left + span - inset, top);
      path.lineTo(left + span, bottom);
      path.lineTo(left, bottom);
      path.closePath();
      return { left, top, span, bottom, path };
    });

    const dust = Array.from({ length: 242 }, () => ({
      x: Math.random() * width,
      startY: Math.random() * fallDistance,
      speed: 51 + Math.random() * 30,
      drift: 9 + Math.random() * 11,
      sway: 3 + Math.random() * 13,
      phase: Math.random() * Math.PI * 2,
      radius: 0.95 + Math.random() * 1.18,
      alpha: 0.28 + Math.random() * 0.45,
      scatter: Math.random(),
      warm: Math.random() > 0.37
    }));

    let inView = false;
    let frame = 0;
    let lastFrame = 0;
    let elapsed = 0;
    let targetProgress = 0;
    let particleProgress = 0;

    function draw(timestamp) {
      const delta = lastFrame ? Math.min((timestamp - lastFrame) / 1000, 0.05) : 0;
      lastFrame = timestamp;
      elapsed += delta;
      particleProgress += (targetProgress - particleProgress) * Math.min(1, delta * 10);
      context.clearRect(0, 0, width, height);

      for (const particle of dust) {
        particle.currentX = (particle.x + elapsed * particle.drift) % width + Math.sin(elapsed * 0.88 + particle.phase) * particle.sway;
        particle.currentY = (particle.startY + elapsed * particle.speed) % fallDistance - 32;
      }

      bands.forEach((band, index) => {
        const fill = clampUnit(particleProgress - index);
        const presence = index === 0 && particleProgress < 0.03
          ? 0
          : clampUnit((particleProgress - index + 0.52) / 0.94);
        if (presence < 0.02) return;

        const leadingEdge = band.left + band.span * fill;
        const density = (0.13 + 0.87 * clampUnit(fill / 0.65)) * (1 - index * 0.14);
        context.save();
        context.clip(band.path);
        for (const particle of dust) {
          const { currentX: x, currentY: y } = particle;
          if (y < band.top || y > band.bottom || x < band.left || x > band.left + band.span) continue;
          const behindEdge = clampUnit((leadingEdge - x) / 36 + 0.3);
          const shimmer = 0.77 + 0.23 * Math.sin(elapsed * 2.1 + particle.phase);
          const intensity = clampUnit((density - particle.scatter) * 10);
          if (!intensity) continue;
          context.globalAlpha = particle.alpha * presence * shimmer * intensity * (0.49 + behindEdge * 0.4);
          context.fillStyle = particle.warm ? "#f9b9c7" : "#fff7f2";
          context.beginPath();
          context.arc(x, y, particle.radius, 0, Math.PI * 2);
          context.fill();
        }
        context.restore();
      });

      frame = requestAnimationFrame(draw);
    }

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const displayWidth = canvas.clientWidth;
      const displayHeight = canvas.clientHeight;
      if (!displayWidth || !displayHeight) return;
      canvas.width = Math.round(displayWidth * ratio);
      canvas.height = Math.round(displayHeight * ratio);
      context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    }

    function setRunning() {
      if (inView && motion.matches && !document.hidden) {
        if (!frame) {
          resize();
          frame = requestAnimationFrame(draw);
        }
        return;
      }

      cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
      context.clearRect(0, 0, width, height);
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      setRunning();
    });
    observer.observe(tree);

    if ("ResizeObserver" in window) {
      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(tree);
    }
    motion.addEventListener("change", setRunning);
    document.addEventListener("visibilitychange", setRunning);

    return value => { targetProgress = value; };
  }

  const gifts = document.querySelector(".gift-tiers");
  const giftScrollSection = gifts.parentElement;
  giftScrollSection.dataset.scrollPinned = "";
  const campaignNav = document.querySelector(".christmas-campaign-nav");
  const campaignLinks = new Map(
    Array.from(campaignNav.querySelectorAll('a[href^="#"]'), link => [link.hash.slice(1), link])
  );
  const campaignSections = Array.from(document.querySelectorAll("main [id]"))
    .filter(section => campaignLinks.has(section.id));
  const firstCampaignLink = campaignNav.querySelector('[aria-current="location"]');
  let activeCampaignLink = firstCampaignLink;
  const tree = gifts.querySelector(".tier-tree");
  const tierOptions = [...gifts.querySelectorAll(".tier-option")];
  const stages = [...tree.querySelectorAll(".tier-tree__stage")];
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const setParticleProgress = createTierParticles(tree, stages, prefersMotion);
  let selectedTier = 1;
  let manualScrollOrigin = null;
  let framePending = false;

  function paintTiers(progress, manual) {
    setParticleProgress(progress);
    const level = clamp(Math.ceil(progress), 1, stages.length);
    tree.dataset.controlled = "";
    tree.toggleAttribute("data-manual", manual);
    if (selectedTier !== level) {
      selectedTier = level;
      tree.dataset.selected = String(level);
      for (const option of tierOptions) {
        option.setAttribute("aria-pressed", String(Number(option.dataset.level) === level));
      }
    }

    for (const [index, stage] of stages.entries()) {
      const stageNumber = Number(stage.dataset.level);
      const fill = clamp(progress - stageNumber + 1, 0, 1);
      stage.style.setProperty("--tier-fill", String(fill));
      tierOptions[index].parentElement.style.setProperty("--tier-rule-progress", String(fill));
      stage.toggleAttribute("data-complete", stageNumber < level);
    }
  }

  function syncCampaignTab() {
    const readingLine = Math.max(campaignNav.offsetHeight + 24, window.innerHeight / 4);
    let nextLink = firstCampaignLink;

    for (const section of campaignSections) {
      if (section.getBoundingClientRect().top <= readingLine) nextLink = campaignLinks.get(section.id);
    }

    if (window.scrollY > 0 && window.scrollY + window.innerHeight >= root.scrollHeight - 1) {
      nextLink = campaignLinks.get(campaignSections.at(-1).id);
    }

    if (nextLink !== activeCampaignLink) {
      activeCampaignLink.removeAttribute("aria-current");
      nextLink.setAttribute("aria-current", "location");
      activeCampaignLink = nextLink;
    }
  }

  function updateCampaignScroll() {
    framePending = false;
    syncCampaignTab();
    if (!prefersMotion.matches) return;

    if (manualScrollOrigin !== null) {
      if (Math.abs(window.scrollY - manualScrollOrigin) < 80) return;
      manualScrollOrigin = null;
    }

    const scrollBounds = giftScrollSection.getBoundingClientRect();
    if (scrollBounds.top > window.innerHeight && !tree.hasAttribute("data-controlled")) return;
    const panelHeight = gifts.getBoundingClientRect().height;
    const centeredTop = (window.innerHeight - panelHeight) / 2;
    const scrollDistance = scrollBounds.height - panelHeight;
    const progress = clamp((centeredTop - scrollBounds.top) / scrollDistance, 0, 1);
    paintTiers(progress * stages.length, false);
  }

  function queueCampaignScrollUpdate() {
    if (framePending) return;
    framePending = true;
    requestAnimationFrame(updateCampaignScroll);
  }

  for (const option of tierOptions) {
    option.addEventListener("click", () => {
      manualScrollOrigin = window.scrollY;
      paintTiers(Number(option.dataset.level), true);
    });
  }

  window.addEventListener("scroll", queueCampaignScrollUpdate, { passive: true });
  window.addEventListener("resize", queueCampaignScrollUpdate);
  window.addEventListener("pageshow", queueCampaignScrollUpdate);
  prefersMotion.addEventListener("change", queueCampaignScrollUpdate);
  queueCampaignScrollUpdate();

  const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  for (const catalog of document.querySelectorAll(".catalog")) {
    const items = catalog.querySelector(".catalog-cart__items");
    const addedItem = catalog.querySelector("[data-added-item]");
    const cartStatus = catalog.querySelector(".catalog-cart__status");

    function refreshCart() {
      let subtotal = 0;
      for (const item of items.querySelectorAll(".catalog-cart__item:not([hidden])")) {
        subtotal += Number(item.dataset.unitPrice) * Number(item.querySelector("[data-quantity-value]").textContent);
      }
      const savings = Math.min(100, subtotal);
      catalog.querySelector("[data-savings]").textContent = currency.format(savings);
      catalog.querySelector("[data-subtotal]").textContent = currency.format(subtotal);
      catalog.querySelector("[data-total]").textContent = currency.format(subtotal - savings);
    }

    catalog.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button) return;

      if (button.hasAttribute("data-quantity")) {
        const item = button.closest(".catalog-cart__item");
        const count = item.querySelector("[data-quantity-value]");
        count.textContent = clamp(Number(count.textContent) + Number(button.dataset.quantity), 1, 99);
        refreshCart();
        return;
      }

      const product = button.closest("[data-product]");
      if (button.hasAttribute("data-add-product")) {
        const count = addedItem.querySelector("[data-quantity-value]");
        count.textContent = addedItem.hidden ? "1" : Math.min(99, Number(count.textContent) + 1);
        addedItem.querySelector("img").src = product.querySelector(".product-card__crop img").src;
        addedItem.hidden = false;
        items.scrollTop = items.scrollHeight;
        cartStatus.textContent = "Added to the preview cart.";
        refreshCart();
        return;
      }

      if (button.hasAttribute("data-preview-checkout")) {
        cartStatus.textContent = "Preview cart. Visit the product page to place an order.";
        return;
      }

      if (button.hasAttribute("data-finish")) {
        for (const swatch of product.querySelectorAll("[data-finish]")) {
          swatch.setAttribute("aria-pressed", String(swatch === button));
        }

        const image = product.querySelector(".product-card__crop img");
        const red = button.dataset.finish === "red";
        image.src = red ? "assets/figma/4223b.png" : "assets/figma/db768.png";
      }
    });
  }

  const form = document.querySelector("[data-newsletter]");
  form.addEventListener("submit", event => {
    event.preventDefault();
    document.querySelector(".site-footer__status").textContent = "Sign-up is unavailable in this preview.";
  });
})();



