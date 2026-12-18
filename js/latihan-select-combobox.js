/* Pytago Latihan select controls styled like the onboarding campus combobox.
 * The native selects remain the source of truth for all existing app logic.
 */
(() => {
  "use strict";

  const SELECT_IDS = ["pilih-waktu", "pilih-level", "pilih-jumlah"];
  const widgets = [];

  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  const svgChevron = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 5.75 4.5 4.5 4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const svgCheck = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.3 6.4 11l6.1-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function associatedLabel(select) {
    const label = Array.from(document.querySelectorAll("label[for]"))
      .find((item) => item.htmlFor === select.id);
    return label || null;
  }

  function buildWidget(select) {
    if (!select || select.dataset.ltComboboxReady === "true") return null;

    const label = associatedLabel(select);
    const labelText = label ? label.textContent.replace(/\s+/g, " ").trim() : "Pilih opsi";
    const triggerId = select.id + "-combobox-trigger";
    const valueId = select.id + "-combobox-value";
    const menuId = select.id + "-combobox-options";

    const wrapper = document.createElement("div");
    wrapper.className = "lt-combobox";
    wrapper.dataset.forSelect = select.id;

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "lt-combobox-trigger";
    trigger.id = triggerId;
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-controls", menuId);

    const value = document.createElement("span");
    value.className = "lt-combobox-value";
    value.id = valueId;

    const chevron = document.createElement("span");
    chevron.className = "lt-combobox-chevron";
    chevron.innerHTML = svgChevron;
    trigger.append(value, chevron);

    const menu = document.createElement("div");
    menu.className = "lt-combobox-menu";
    menu.id = menuId;
    menu.setAttribute("role", "listbox");
    menu.setAttribute("aria-label", labelText);
    menu.hidden = true;

    const host = select.parentNode;
    host.insertBefore(wrapper, select);
    wrapper.append(trigger, menu, select);

    select.classList.add("lt-combobox-native");
    select.dataset.ltComboboxReady = "true";
    // Keep the native select as the application's value/event source, but remove
    // its visual control entirely so only the custom combobox is shown.
    select.style.setProperty("display", "none", "important");
    select.setAttribute("tabindex", "-1");
    select.setAttribute("aria-hidden", "true");

    if (label) {
      if (!label.id) label.id = select.id + "-combobox-label";
      label.htmlFor = triggerId;
      trigger.setAttribute("aria-labelledby", label.id + " " + valueId);
    } else {
      trigger.setAttribute("aria-label", labelText);
    }

    const optionButtons = () => Array.from(menu.querySelectorAll(".lt-combobox-option:not(:disabled)"));

    function render() {
      const options = Array.from(select.options);
      const selected = select.selectedOptions[0] || options[0] || null;
      const selectedText = selected ? selected.textContent.trim() : "Pilih opsi";
      value.textContent = selectedText;
      trigger.title = selectedText;
      trigger.disabled = select.disabled;
      trigger.setAttribute("aria-label", labelText + ": " + selectedText);

      menu.innerHTML = options.map((option) => {
        const isSelected = !!selected && option.value === selected.value;
        return '<button type="button" class="lt-combobox-option" role="option" data-value="' +
          escapeHTML(option.value) + '" aria-selected="' + (isSelected ? "true" : "false") + '"' +
          (option.disabled ? " disabled" : "") + '><span>' + escapeHTML(option.textContent.trim()) +
          '</span><span class="lt-combobox-check"' + (isSelected ? ' data-visible="true"' : '') + '>' +
          svgCheck + "</span></button>";
      }).join("");
    }

    function close(restoreFocus) {
      menu.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      if (restoreFocus) trigger.focus();
    }

    function open(focusSelected) {
      if (trigger.disabled) return;
      render();
      menu.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      if (focusSelected) {
        const selectedIndex = Array.from(select.options).findIndex((option) =>
          option.value === select.value && !option.disabled
        );
        const buttons = optionButtons();
        const target = buttons[Math.max(0, selectedIndex)];
        if (target) target.focus();
      }
    }

    function choose(button) {
      if (!button || button.disabled) return;
      const nextValue = button.dataset.value;
      if (select.value !== nextValue) {
        select.value = nextValue;
        select.dispatchEvent(new Event("change", { bubbles: true }));
      } else {
        render();
      }
      close(true);
    }

    trigger.addEventListener("click", () => {
      if (menu.hidden) open(false);
      else close(false);
    });

    trigger.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (menu.hidden) open(true);
        else {
          const buttons = optionButtons();
          const selectedIndex = buttons.findIndex((button) => button.getAttribute("aria-selected") === "true");
          const targetIndex = event.key === "ArrowDown"
            ? Math.min(buttons.length - 1, Math.max(0, selectedIndex + 1))
            : Math.max(0, selectedIndex - 1);
          if (buttons[targetIndex]) buttons[targetIndex].focus();
        }
      } else if (event.key === "Escape" && !menu.hidden) {
        event.preventDefault();
        close(false);
      }
    });

    menu.addEventListener("click", (event) => {
      const button = event.target.closest(".lt-combobox-option");
      if (button && menu.contains(button)) choose(button);
    });

    menu.addEventListener("keydown", (event) => {
      const buttons = optionButtons();
      const current = buttons.indexOf(document.activeElement);
      let next = current;
      if (event.key === "ArrowDown") next = Math.min(buttons.length - 1, current + 1);
      else if (event.key === "ArrowUp") next = Math.max(0, current - 1);
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = buttons.length - 1;
      else if (event.key === "Escape") {
        event.preventDefault();
        close(true);
        return;
      } else return;

      event.preventDefault();
      if (buttons[next]) buttons[next].focus();
    });

    select.addEventListener("change", render);
    document.addEventListener("pointerdown", (event) => {
      if (!wrapper.contains(event.target) && !menu.hidden) close(false);
    });

    render();

    return {
      select,
      refresh: render,
      isOpen: () => !menu.hidden
    };
  }

  SELECT_IDS.forEach((id) => {
    const widget = buildWidget(document.getElementById(id));
    if (widget) widgets.push(widget);
  });

  // app.js restores the saved defaults while opening Latihan. Refresh the
  // display after that synchronous navigation work has completed.
  if (document.body && "MutationObserver" in window) {
    const observer = new MutationObserver(() => {
      if (document.body.dataset.hal === "setup") {
        widgets.forEach((widget) => widget.refresh());
      }
    });
    observer.observe(document.body, { attributes: true, attributeFilter: ["data-hal"] });
  }
})();
