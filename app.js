/* ==========================================================================
   Trezel — app.js
   --------------------------------------------------------------------------
   1. Day / night theme
      • Clicking #theme-toggle switches between the day and night themes.
      • The choice is saved in localStorage ("trezel-theme") so it is
        remembered on the next visit.
      • On a first visit (nothing saved yet) the device's colour preference
        (prefers-color-scheme) is used.
      • The theme is applied by setting data-theme="dark" or data-theme="light"
        on the <html> element; all colours live in style.css.

   2. Search & category filter
      • The header search bar (#search-bar) filters the category cards on
        this page. Pressing Enter in #search-input or clicking the magnifier
        button (#search-button) applies the text; choosing a category in
        #search-category filters straight away.
      • Each card is matched by its title, its data-keywords and its
        data-category list (see index.html).
      • A summary bar (#search-results) shows the result count and a
        "Clear search" button that restores the full page.

   3. Footer newsletter
      • Clicking #newsletter-button or pressing Enter in #newsletter-email
        checks the address and shows a short message in #newsletter-message.
      • Front-end demo only: nothing is sent anywhere.
   --------------------------------------------------------------------------
   Loaded in <head>, so the saved theme is applied before the page is painted
   and the page never flashes in the wrong theme. Everything else runs once
   the page has been parsed (DOMContentLoaded).
   ========================================================================== */

(function () {
  "use strict";

  var STORAGE_KEY = "trezel-theme";
  var root = document.documentElement;

  /* ======================================================================
     1. Day / night theme
     ====================================================================== */

  /* Read the saved theme. Returns "dark", "light" or null. */
  function getSavedTheme() {
    try {
      var saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === "dark" || saved === "light" ? saved : null;
    } catch (error) {
      // localStorage can be blocked (e.g. strict privacy settings).
      return null;
    }
  }

  /* Saved choice first, otherwise follow the device setting. */
  function getInitialTheme() {
    var saved = getSavedTheme();
    if (saved) {
      return saved;
    }

    var prefersDark =
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    return prefersDark ? "dark" : "light";
  }

  function saveTheme(theme) {
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch (error) {
      // Saving is optional; switching still works for this page view.
    }
  }

  /* Apply the theme to the page and keep the toggle button's label in sync. */
  function applyTheme(theme) {
    var isDark = theme === "dark";
    var label = isDark ? "Switch to day mode" : "Switch to night mode";

    root.setAttribute("data-theme", isDark ? "dark" : "light");

    var button = document.getElementById("theme-toggle");
    if (button) {
      button.setAttribute("aria-pressed", String(isDark));
      button.setAttribute("aria-label", label);
      button.setAttribute("title", label);
    }
  }

  /* 1. Apply the theme straight away. The button does not exist yet at this
        point (the script runs in <head>); applyTheme handles that safely. */
  applyTheme(getInitialTheme());

  /* ======================================================================
     2. Search & category filter
     ====================================================================== */

  function setUpSearch() {
    var searchButton = document.getElementById("search-button");
    var select = document.getElementById("search-category");
    var input = document.getElementById("search-input");
    var resultsBar = document.getElementById("search-results");
    var resultsText = document.getElementById("search-results-text");
    var clearButton = document.getElementById("search-clear");
    var boxes = document.querySelector(".boxes");

    if (!searchButton || !select || !input || !boxes) {
      return;
    }

    /* Collect each card once: its categories and all text that can be
       matched against what the visitor types. */
    var cards = Array.prototype.slice
      .call(document.querySelectorAll(".boxes .box, .boxes .best-sellers"))
      .map(function (card) {
        var titleEl = card.querySelector(".box-title");
        var title = titleEl
          ? titleEl.textContent.replace(/\s+/g, " ").trim()
          : "";
        var keywords = card.getAttribute("data-keywords") || "";
        var categories = (card.getAttribute("data-category") || "")
          .split("|")
          .map(function (category) {
            return category.trim().toLowerCase();
          })
          .filter(Boolean);

        return {
          el: card,
          categories: categories,
          text: (
            title +
            " " +
            keywords +
            " " +
            categories.join(" ")
          ).toLowerCase()
        };
      });

    function applyFilter(shouldScroll) {
      var category = select.value;
      var categoryKey = category.toLowerCase();
      var query = input.value.replace(/\s+/g, " ").trim();
      var tokens = query ? query.toLowerCase().split(" ") : [];
      var isAll = categoryKey === "all";
      var isActive = !isAll || tokens.length > 0;
      var visibleCount = 0;

      cards.forEach(function (card) {
        var matchesCategory =
          isAll || card.categories.indexOf(categoryKey) !== -1;
        var matchesQuery = tokens.every(function (token) {
          return card.text.indexOf(token) !== -1;
        });
        var show = matchesCategory && matchesQuery;

        card.el.hidden = !show;
        if (show) {
          visibleCount += 1;
        }
      });

      boxes.classList.toggle("is-filtered", isActive);

      if (!resultsBar || !resultsText) {
        return;
      }

      if (!isActive) {
        resultsText.textContent = "";
        resultsBar.hidden = true;
        return;
      }

      var forQuery = query ? ' for "' + query + '"' : "";
      var inCategory = isAll ? "" : " in " + category;
      var message;

      if (visibleCount > 0) {
        message =
          "Showing " +
          visibleCount +
          (visibleCount === 1 ? " result" : " results") +
          forQuery +
          inCategory;
      } else {
        message =
          "No results found" +
          forQuery +
          inCategory +
          ". Try a different search or category.";
      }

      resultsText.textContent = message;
      resultsBar.hidden = false;

      if (shouldScroll) {
        resultsBar.scrollIntoView({ block: "start" });
      }
    }

    /* Search: clicking the magnifier button. */
    searchButton.addEventListener("click", function () {
      applyFilter(true);
    });

    /* Category: filter straight away when the dropdown changes. */
    select.addEventListener("change", function () {
      var hasQuery = input.value.trim() !== "";
      applyFilter(select.value.toLowerCase() !== "all" || hasQuery);
    });

    /* Search box keys: Enter runs the search, Escape clears the text.
       Emptying the box restores the full page (or the current category)
       without needing to press Enter. */
    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        applyFilter(true);
      } else if (event.key === "Escape" && input.value !== "") {
        input.value = "";
        applyFilter(false);
      }
    });

    input.addEventListener("input", function () {
      if (input.value.trim() === "") {
        applyFilter(false);
      }
    });

    if (clearButton) {
      clearButton.addEventListener("click", function () {
        input.value = "";
        select.selectedIndex = 0;
        applyFilter(false);
      });
    }
  }

  /* ======================================================================
     3. Footer newsletter (front-end demo)
     ====================================================================== */

  function setUpNewsletter() {
    var input = document.getElementById("newsletter-email");
    var button = document.getElementById("newsletter-button");
    var message = document.getElementById("newsletter-message");

    if (!input || !button || !message) {
      return;
    }

    function showMessage(text, state) {
      message.textContent = text;
      message.setAttribute("data-state", state);
    }

    function subscribe() {
      var email = input.value.trim();

      if (email === "") {
        showMessage("Please enter your email address.", "error");
        input.focus();
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showMessage("Please enter a valid email address.", "error");
        input.focus();
        return;
      }

      showMessage("Thanks! You're on the list.", "success");
      input.value = "";
    }

    button.addEventListener("click", subscribe);

    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        subscribe();
      }
    });

    /* Hide the message again as soon as the visitor edits the address. */
    input.addEventListener("input", function () {
      if (message.textContent !== "") {
        message.textContent = "";
        message.removeAttribute("data-state");
      }
    });
  }

  /* 2. Once the page is parsed, connect the toggle, search and newsletter. */
  document.addEventListener("DOMContentLoaded", function () {
    var button = document.getElementById("theme-toggle");
    applyTheme(getInitialTheme());

    if (button) {
      button.addEventListener("click", function () {
        var nextTheme =
          root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        applyTheme(nextTheme);
        saveTheme(nextTheme);
      });
    }

    setUpSearch();
    setUpNewsletter();
  });

  /* 3. Keep other open tabs of the site in sync. */
  window.addEventListener("storage", function (event) {
    if (event.key !== STORAGE_KEY) {
      return;
    }
    applyTheme(event.newValue === "dark" ? "dark" : "light");
  });
})();
