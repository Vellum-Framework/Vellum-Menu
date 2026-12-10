(function() {
  // For this script I thought it best to use Vue's render functions to dynamically make everything in JS rather than have several UI files
  "use strict";

  const { h, ref } = window.Vue;
  let messageHandler = function() {};

  async function emitServer(eventName, payload) {
    await window.KcdMp.emitServer("vellum-menu:" + eventName, payload);
  }

  async function copyText(value) {
    const text = typeof value === "object" && value !== null ? JSON.stringify(value) : String(value);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      try {
        if (!document.execCommand("copy")) {
          throw new Error("The browser rejected the clipboard copy command.");
        }
      } finally {
        textarea.remove();
      }
    }
  }

  const menuElement = {
    props: {
      element: {
        type: Object,
        required: true
      }
    },

    methods: {
      sendCallback(value, hasValue) {
        const payload = { ...this.element };
        if (hasValue) {
          this.element.data.value = value;
          payload.value = value;
        }
        this.$emit("action", { action: "callback", payload });
      },
    },

    render() {
      const element = this.element;
      const data = element.data;
      const type = String(element.type || "").toLowerCase();
      let content;

      switch (type) {
        case "header":
          content = h("h1", data.value);
          break;
        case "line":
          content = h("hr");
          break;
        case "button":
          content = h("button", {
            class: "menu-button",
            style: data.elementStyle,
            onClick: () => {
              if (Object.prototype.hasOwnProperty.call(data, "copyToClip")) {
                copyText(data.copyToClip).catch(error => {
                  console.error("Failed to copy button value to clipboard.", error);
                });
              }
              this.sendCallback();
            }
          }, [data.value])
          break;
        case "text":
          content = h("p", {
            class: "text-display",
            style: data.elementStyle
          }, [data.value])
          break;
        case "input":
          content = h("input", {
            class: "menu-input",
            type: "text",
            value: data.value == null ? "" : String(data.value),
            placeholder: data.placeholder || "",
            style: data.elementStyle,
            onInput: event => {
              data.value = event.target.value;
            }
          });
          break;
        case "slider": {
          const min = data.min;
          const max = data.max;
          const step = data.step;
          const configuredValue = data.value;
          const value = Number.isFinite(configuredValue) ? Math.min(max, Math.max(min, configuredValue)) : min;

          content = h("div", {
            class: "menu-slider",
            style: data.elementStyle
          }, [
            h("label", { class: "menu-slider-label" }, [
              data.label || "Value",
              h("output", { class: "menu-slider-value" }, String(value))
            ]),
            h("input", {
              type: "range",
              min,
              max,
              step,
              value,
              "aria-label": data.label || "Value",
              onInput: event => {
                data.value = Number(event.target.value);
              }
            })
          ]);
          break;
        }
        case "grid": {
          // Use only `data.grids`, with each grid's contents inside its `elements` array.
          const gridGroups = Array.isArray(data.grids) ? data.grids : [];

          content = h("div", {
            class: "menu-grid"
          }, gridGroups.map((grid, index) => {
            const hasCellElements = grid && Array.isArray(grid.elements);
            const cellElements = hasCellElements ? grid.elements : [];

            return h("div", {
              key: grid.elementId,
              class: "menu-grid-cell"
            }, cellElements.map((gridElement, elementIndex) =>
              h(menuElement, {
                key: gridElement.elementId ?? elementIndex,
                element: { ...gridElement, menuId: this.element.menuId },
                // Bubble child button actions up to the menu.
                onAction: action => this.$emit("action", action)
              })
            ));
          }));
          break;
        }
      }


      /*
        Making a div with a class and style as a prop and content as a child.
        Effectively creating, for example not 100% accurate, this structure inside of HTML
        <div class: "menu-element"; style: "data.style">
          <h1>
            Whatever data.value is
          </h1>
        </div>
      */
      return h("div", {
        class: "menu-element",
        style: data.containerDivStyle || element.style || "",
      }, [content]);
    }
  }

  const menuFrame = {
    components: { menuElement },

    props: {
      menu: {
        type: Object,
        required: true
      }
    },

    methods: {
      close() {
        this.$emit("closed", this.menu.menuId);
      },
      forwardAction(action) {
        if (action.action === "callback") {
          action = {
            ...action,
            payload: {
              ...action.payload,
              menu: this.menu,
              activePage: this.menu.activePage
            }
          };
        }
        this.$emit("menu-action", action)
      }
    },

    render() {
      const config = this.menu.config || {};
      const side = config.side === "left" || config.side === "right" ? config.side : null;
      const activePage = this.menu.activePage || {};
      const elements = Array.isArray(activePage) ? activePage : (activePage.elements || []);

      let entries;
      if (Array.isArray(elements)) {
        entries = elements.map((element, index) => ({ // Loops through every element
          key: element.elementId ?? index, // If they dont pass a .elementId in their lua then we default to the index
          element
        }))
      } else if (elements && typeof elements === "object") {
        entries = Object.keys(elements).map((key) => ({ key, element: elements[key] }));
      } else {
        entries = [];
      }
      const closeButton = this.menu.enableCloseBtn === false
        ? null
        : h("button", {
            type: "button",
            class: "close-button", "aria-label": "Close menu",
            title: "Close menu",
            onClick: this.close,
          }, "×");

      /*
        The end result will be something like

        <section>
          <header>
            <span></span>
            <button>x</button>
          </header>

          <div>

            // Comment: Now comes our html from our menuElement itself. This is example so not fully accurate.
            <div class: "menu-element"; style: "data.style">
              <h1>
                Whatever data.value is
              </h1>
            </div>

            //end content from menuElement itself
          </div>
        </section>
      */
      return h("section", {
        class: ["menu-panel", side && `menu-panel--${side}`],
        style: {
          width: side ? "50vw" : config.width,
          height: side ? "100vh" : config.height
        }
      }, [
        h("header", {
          class: "menu-title",
          style: { cursor: "default", touchAction: "auto" }
        }, [
          h("span", config.title),
          closeButton
        ]),
        h("div", { class: "menu-content" }, entries.map((entry) =>
          h(menuElement, {
            key: entry.key,
            element: { ...entry.element, menuId: this.menu.menuId }, // Include the MenuId into the element so that we can allow scripters to easily sort for just their event
            onAction: this.forwardAction
          })
        ))
      ])
    }
  }


  const app = window.Vue.createApp({
    components: { menuFrame },

    setup() {
      const activeMenu = ref(null);

      function prepMessage(receivedMessage) { // This function handles messages coming in from the lua side
        let message = receivedMessage;
        if (typeof message === "string") {
          try {
            message = JSON.parse(message);
          } catch (error) {
            console.log("Ignoring Invalid JSON");
          }
        }

        if (message.action === "createmenu") {
          if (message.menuId !== null) {
            activeMenu.value = message;
          }
        } else if (message.action === "closemenu" && activeMenu.value && String(activeMenu.value.menuId) === String(message.menuid)) {
          activeMenu.value = null;
        } else if (message.action === "updateelement") {
          const elementList = activeMenu.value.activePage.elements;
          if (Array.isArray(elementList) && message.newElementData.elementId != null) {
            const elementIndex = elementList.find(element => element.elementId === message.newElementData.elementId);
            elementList[elementIndex] = message.newElementData;
          }
        }
      }
      messageHandler = prepMessage;

      function closeMenu() {
        const menu = activeMenu.value;
        if (!menu) return;

        emitServer("callback", { menuId: menu.menuId, closed: true });
        emitServer("close", { menu });
        activeMenu.value = null;
      }

      /*
        The end result will be something like

        <main>

          // Comment: Content from our menuFrame
          <section>
            <header>
              <span></span>
              <button>x</button>
            </header>

            <div>

              // Comment: Now comes our html from our menuElement itself. This is example so not fully accurate.
              <div class: "menu-element"; style: "data.style">
                // Comment: Note in this example there is only one menuElement present but in a real use case there will be many more.
                <h1>
                  Whatever data.value is
                </h1>
              </div>

              //end content from menuElement itself
            </div>
          </section>
          // end content from our menuFrame

        </main>
      */
      return () => h("main", [
        activeMenu.value ? h(menuFrame, {
          key: String(activeMenu.value.menuId),
          menu: activeMenu.value,
          onClosed: closeMenu,
          onMenuAction: action => emitServer(action.action, action.payload)
        }) : null
      ])
    }
  })

  app.mount("#app");

  window.KcdMp.onMessage(messageHandler); // This allows messages received on KcdMp's side to be handled by our messageHandler function
  window.addEventListener("message", (event) => messageHandler(event.data)); // This just creates a listener and calls and passes the data received to our messageHandler funct
})();