(function () {
  "use strict";

  var header = document.getElementById("site-header");
  var navToggle = document.getElementById("nav-toggle");
  var nav = document.getElementById("nav");
  var toTop = document.getElementById("to-top");
  var navLinks = nav ? Array.prototype.slice.call(nav.querySelectorAll("a")) : [];

  var currentPage = location.pathname.split("/").pop() || "index.html";
  navLinks.forEach(function (link) {
    var target = new URL(link.href, location.href);
    if (target.origin === location.origin && !target.hash && target.pathname.split("/").pop() === currentPage) {
      link.classList.add("is-active");
      link.setAttribute("aria-current", "page");
    }
  });

  function closeNav() {
    nav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "メニューを開く");
  }

  if (navToggle && nav) {
    navToggle.addEventListener("click", function () {
      var isOpen = nav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
      navToggle.setAttribute("aria-label", isOpen ? "メニューを閉じる" : "メニューを開く");
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        closeNav();
        navToggle.focus();
      }
    });
    navLinks.forEach(function (link) {
      link.addEventListener("click", closeNav);
    });
  }

  function onScroll() {
    var scrollY = window.scrollY || window.pageYOffset;

    if (header) {
      header.classList.toggle("is-scrolled", scrollY > 8);
    }

    if (toTop) {
      toTop.classList.toggle("is-visible", scrollY > 480);
    }
  }

  var ticking = false;
  window.addEventListener(
    "scroll",
    function () {
      if (!ticking) {
        window.requestAnimationFrame(function () {
          onScroll();
          ticking = false;
        });
        ticking = true;
      }
    },
    { passive: true }
  );
  onScroll();

  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  var scrollCue = document.getElementById("scroll-cue");
  var hero = document.getElementById("hero");
  if (scrollCue && hero) {
    scrollCue.addEventListener("click", function () {
      window.scrollTo({ top: hero.offsetHeight, behavior: "smooth" });
    });
  }

  var revealTargets = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealTargets.length) {
    // Only hide-then-animate once we know JS can actually reveal the
    // content again; otherwise every .reveal element stays visible
    // (see the default CSS rule for .reveal).
    document.body.classList.add("reveal-armed");
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );
    revealTargets.forEach(function (target) {
      observer.observe(target);
    });
  }

  var copyrightYear = document.getElementById("copyright-year");
  if (copyrightYear) {
    copyrightYear.textContent = String(new Date().getFullYear());
  }

  // Event names only, no form values, no cookies, no endpoint or external script.
  var metricNames = new Set([
    "corporate_mobile_calculation_start", "corporate_mobile_calculation_complete",
    "corporate_mobile_save", "corporate_mobile_print", "family_tool_start",
    "family_tool_complete", "family_tool_print", "family_tool_save", "family_tool_share",
    "erp_tool_start", "erp_tool_complete", "erp_tool_print",
    "guide_to_service", "service_to_contact", "contact_submit_success", "business_inquiry_success"
  ]);
  window.astroTrack = function (name) {
    if (!metricNames.has(name)) return;
    window.dispatchEvent(new CustomEvent("astro:metric", {detail:{event:name, page:currentPage}}));
  };
  var toolScreens = {
    "family-mobile.html":{key:"family",form:"#family-form"},
    "erp-guide.html":{key:"erp",form:"#erp-calculator"}
  };
  var serviceScreens = new Set(["corporate-mobile.html","erp-service.html","services.html"]);
  var guideScreens = new Set(["guides.html","corporate-mobile-guide.html","corporate-mobile-simulator.html","erp-guide.html","family-mobile.html","mobile-guide.html","phone-transfer.html","subscription-guide.html"]);
  document.addEventListener("click", function(event) {
    var link=event.target.closest("a[href]");
    if (!link || link.origin!==location.origin) return;
    var target=link.pathname.split("/").pop();
    if (guideScreens.has(currentPage) && serviceScreens.has(target)) window.astroTrack("guide_to_service");
    if (serviceScreens.has(currentPage) && target==="contact.html") window.astroTrack("service_to_contact");
  });
  var toolScreen=toolScreens[currentPage];
  if (toolScreen) {
    var localForm=document.querySelector(toolScreen.form);
    if (localForm) {
      localForm.addEventListener("input",function(){window.astroTrack(toolScreen.key+"_tool_start");},{once:true});
      localForm.addEventListener("submit",function(){
        if(toolScreen.key!=="family" && localForm.checkValidity()) window.astroTrack(toolScreen.key+"_tool_complete");
      });
    }
    window.addEventListener("beforeprint",function(){window.astroTrack(toolScreen.key+"_tool_print");});
  }

  var contactForm = document.getElementById("contact-form");
  var formStatus = document.getElementById("form-status");
  if (contactForm && formStatus) {
    contactForm.addEventListener("submit", function (event) {
      event.preventDefault();

      // Honeypot: if this hidden field got filled in, silently drop it.
      if (contactForm.elements.botcheck && contactForm.elements.botcheck.checked) {
        return;
      }

      var submitButton = contactForm.querySelector(".form-submit");
      submitButton.disabled = true;
      formStatus.textContent = "送信中です…";
      formStatus.className = "form-status";

      fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(contactForm),
      })
        .then(function (response) {
          return response.json().then(function (data) {
            return { ok: response.ok && data.success, data: data };
          });
        })
        .then(function (result) {
          if (result.ok) {
            window.astroTrack("contact_submit_success");
            if (["mobile","erp","ec"].includes(contactForm.elements.topic?.value)) window.astroTrack("business_inquiry_success");
            formStatus.textContent = "送信しました。お問い合わせいただきありがとうございます。";
            formStatus.className = "form-status is-success";
            contactForm.reset();
          } else {
            formStatus.textContent = "送信に失敗しました。お手数ですが、下記のメールアドレスから直接ご連絡ください。";
            formStatus.className = "form-status is-error";
          }
        })
        .catch(function () {
          formStatus.textContent = "送信に失敗しました。お手数ですが、下記のメールアドレスから直接ご連絡ください。";
          formStatus.className = "form-status is-error";
        })
        .finally(function () {
          submitButton.disabled = false;
        });
    });
  }
})();
