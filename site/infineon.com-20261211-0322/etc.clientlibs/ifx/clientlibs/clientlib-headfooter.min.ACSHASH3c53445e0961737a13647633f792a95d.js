/*******************************************************************************
 * Copyright 2019 Adobe
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 ******************************************************************************/

/**
 * Element.matches()
 * https://developer.mozilla.org/enUS/docs/Web/API/Element/matches#Polyfill
 */
if (!Element.prototype.matches) {
    Element.prototype.matches = Element.prototype.msMatchesSelector || Element.prototype.webkitMatchesSelector;
}

// eslint-disable-next-line valid-jsdoc
/**
 * Element.closest()
 * https://developer.mozilla.org/enUS/docs/Web/API/Element/closest#Polyfill
 */
if (!Element.prototype.closest) {
    Element.prototype.closest = function(s) {
        "use strict";
        var el = this;
        if (!document.documentElement.contains(el)) {
            return null;
        }
        do {
            if (el.matches(s)) {
                return el;
            }
            el = el.parentElement || el.parentNode;
        } while (el !== null && el.nodeType === 1);
        return null;
    };
}

/*******************************************************************************
 * Copyright 2019 Adobe
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 ******************************************************************************/
(function() {
    "use strict";

    var containerUtils = window.CQ && window.CQ.CoreComponents && window.CQ.CoreComponents.container && window.CQ.CoreComponents.container.utils ? window.CQ.CoreComponents.container.utils : undefined;
    if (!containerUtils) {
        // eslint-disable-next-line no-console
        console.warn("Accordion: container utilities at window.CQ.CoreComponents.container.utils are not available. This can lead to missing features. Ensure the core.wcm.components.commons.site.container client library is included on the page.");
    }
    var dataLayerEnabled;
    var dataLayer;
    var dataLayerName;
    var delay = 100;

    var NS = "cmp";
    var IS = "accordion";

    var keyCodes = {
        ENTER: 13,
        SPACE: 32,
        END: 35,
        HOME: 36,
        ARROW_LEFT: 37,
        ARROW_UP: 38,
        ARROW_RIGHT: 39,
        ARROW_DOWN: 40
    };

    var selectors = {
        self: "[data-" + NS + '-is="' + IS + '"]'
    };

    var cssClasses = {
        button: {
            disabled: "cmp-accordion__button--disabled",
            expanded: "cmp-accordion__button--expanded"
        },
        panel: {
            hidden: "cmp-accordion__panel--hidden",
            expanded: "cmp-accordion__panel--expanded"
        }
    };

    var dataAttributes = {
        item: {
            expanded: "data-cmp-expanded"
        }
    };

    var properties = {
        /**
         * Determines whether a single accordion item is forced to be expanded at a time.
         * Expanding one item will collapse all others.
         *
         * @memberof Accordion
         * @type {Boolean}
         * @default false
         */
        "singleExpansion": {
            "default": false,
            "transform": function(value) {
                return !(value === null || typeof value === "undefined");
            }
        }
    };

    /**
     * Accordion Configuration.
     *
     * @typedef {Object} AccordionConfig Represents an Accordion configuration
     * @property {HTMLElement} element The HTMLElement representing the Accordion
     * @property {Object} options The Accordion options
     */

    /**
     * Accordion.
     *
     * @class Accordion
     * @classdesc An interactive Accordion component for toggling panels of related content
     * @param {AccordionConfig} config The Accordion configuration
     */
    function Accordion(config) {
        var that = this;

        if (config && config.element) {
            init(config);
        }

        /**
         * Initializes the Accordion.
         *
         * @private
         * @param {AccordionConfig} config The Accordion configuration
         */
        function init(config) {
            that._config = config;

            // prevents multiple initialization
            config.element.removeAttribute("data-" + NS + "-is");

            setupProperties(config.options);
            cacheElements(config.element);

            if (that._elements["item"]) {
                // ensures multiple element types are arrays.
                that._elements["item"] = Array.isArray(that._elements["item"]) ? that._elements["item"] : [that._elements["item"]];
                that._elements["button"] = Array.isArray(that._elements["button"]) ? that._elements["button"] : [that._elements["button"]];
                that._elements["panel"] = Array.isArray(that._elements["panel"]) ? that._elements["panel"] : [that._elements["panel"]];

                if (that._properties.singleExpansion) {
                    var expandedItems = getExpandedItems();
                    // multiple expanded items annotated, display the last item open.
                    if (expandedItems.length > 1) {
                        toggle(expandedItems.length - 1);
                    }
                }

                refreshItems();
                bindEvents();
                scrollToDeepLinkIdInAccordion();
            }
            if (window.Granite && window.Granite.author && window.Granite.author.MessageChannel) {
                /*
                 * Editor message handling:
                 * - subscribe to "cmp.panelcontainer" message requests sent by the editor frame
                 * - check that the message data panel container type is correct and that the id (path) matches this specific Accordion component
                 * - if so, route the "navigate" operation to enact a navigation of the Accordion based on index data
                 */
                window.CQ.CoreComponents.MESSAGE_CHANNEL = window.CQ.CoreComponents.MESSAGE_CHANNEL || new window.Granite.author.MessageChannel("cqauthor", window);
                window.CQ.CoreComponents.MESSAGE_CHANNEL.subscribeRequestMessage("cmp.panelcontainer", function(message) {
                    if (message.data && message.data.type === "cmp-accordion" && message.data.id === that._elements.self.dataset["cmpPanelcontainerId"]) {
                        if (message.data.operation === "navigate") {
                            // switch to single expansion mode when navigating in edit mode.
                            var singleExpansion = that._properties.singleExpansion;
                            that._properties.singleExpansion = true;
                            toggle(message.data.index);

                            // revert to the configured state.
                            that._properties.singleExpansion = singleExpansion;
                        }
                    }
                });
            }
        }

        /**
         * Displays the panel containing the element that corresponds to the deep link in the URI fragment
         * and scrolls the browser to this element.
         */
        function scrollToDeepLinkIdInAccordion() {
            if (containerUtils) {
                var deepLinkItemIdx = containerUtils.getDeepLinkItemIdx(that, "item", "item");
                if (deepLinkItemIdx > -1) {
                    var deepLinkItem = that._elements["item"][deepLinkItemIdx];
                    if (deepLinkItem && !deepLinkItem.hasAttribute(dataAttributes.item.expanded)) {
                        // if single expansion: close all accordion items
                        if (that._properties.singleExpansion) {
                            for (var j = 0; j < that._elements["item"].length; j++) {
                                if (that._elements["item"][j].hasAttribute(dataAttributes.item.expanded)) {
                                    setItemExpanded(that._elements["item"][j], false, true);
                                }
                            }
                        }
                        // expand the accordion item containing the deep link
                        setItemExpanded(deepLinkItem, true, true);
                    }
                    var hashId = window.location.hash.substring(1);
                    if (hashId) {
                        var hashItem = document.querySelector("[id='" + hashId + "']");
                        if (hashItem) {
                            hashItem.scrollIntoView();
                        }
                    }
                }
            }
        }

        /**
         * Caches the Accordion elements as defined via the {@code data-accordion-hook="ELEMENT_NAME"} markup API.
         *
         * @private
         * @param {HTMLElement} wrapper The Accordion wrapper element
         */
        function cacheElements(wrapper) {
            that._elements = {};
            that._elements.self = wrapper;
            var hooks = that._elements.self.querySelectorAll("[data-" + NS + "-hook-" + IS + "]");

            for (var i = 0; i < hooks.length; i++) {
                var hook = hooks[i];
                if (hook.closest("." + NS + "-" + IS) === that._elements.self) { // only process own accordion elements
                    var capitalized = IS;
                    capitalized = capitalized.charAt(0).toUpperCase() + capitalized.slice(1);
                    var key = hook.dataset[NS + "Hook" + capitalized];
                    if (that._elements[key]) {
                        if (!Array.isArray(that._elements[key])) {
                            var tmp = that._elements[key];
                            that._elements[key] = [tmp];
                        }
                        that._elements[key].push(hook);
                    } else {
                        that._elements[key] = hook;
                    }
                }
            }
        }

        /**
         * Sets up properties for the Accordion based on the passed options.
         *
         * @private
         * @param {Object} options The Accordion options
         */
        function setupProperties(options) {
            that._properties = {};

            for (var key in properties) {
                if (Object.prototype.hasOwnProperty.call(properties, key)) {
                    var property = properties[key];
                    var value = null;

                    if (options && options[key] != null) {
                        value = options[key];

                        // transform the provided option
                        if (property && typeof property.transform === "function") {
                            value = property.transform(value);
                        }
                    }

                    if (value === null) {
                        // value still null, take the property default
                        value = properties[key]["default"];
                    }

                    that._properties[key] = value;
                }
            }
        }

        /**
         * Binds Accordion event handling.
         *
         * @private
         */
        function bindEvents() {
            window.addEventListener("hashchange", scrollToDeepLinkIdInAccordion, false);
            var buttons = that._elements["button"];
            if (buttons) {
                for (var i = 0; i < buttons.length; i++) {
                    (function(index) {
                        buttons[i].addEventListener("click", function(event) {
                            toggle(index);
                            focusButton(index);
                        });
                        buttons[i].addEventListener("keydown", function(event) {
                            onButtonKeyDown(event, index);
                        });
                    })(i);
                }
            }
        }

        /**
         * Handles button keydown events.
         *
         * @private
         * @param {Object} event The keydown event
         * @param {Number} index The index of the button triggering the event
         */
        function onButtonKeyDown(event, index) {
            var lastIndex = that._elements["button"].length - 1;

            switch (event.keyCode) {
                case keyCodes.ARROW_LEFT:
                case keyCodes.ARROW_UP:
                    event.preventDefault();
                    if (index > 0) {
                        focusButton(index - 1);
                    }
                    break;
                case keyCodes.ARROW_RIGHT:
                case keyCodes.ARROW_DOWN:
                    event.preventDefault();
                    if (index < lastIndex) {
                        focusButton(index + 1);
                    }
                    break;
                case keyCodes.HOME:
                    event.preventDefault();
                    focusButton(0);
                    break;
                case keyCodes.END:
                    event.preventDefault();
                    focusButton(lastIndex);
                    break;
                case keyCodes.ENTER:
                case keyCodes.SPACE:
                    event.preventDefault();
                    toggle(index);
                    focusButton(index);
                    break;
                default:
                    return;
            }
        }

        /**
         * General handler for toggle of an item.
         *
         * @private
         * @param {Number} index The index of the item to toggle
         */
        function toggle(index) {
            var item = that._elements["item"][index];
            if (item) {
                if (that._properties.singleExpansion) {
                    // ensure only a single item is expanded if single expansion is enabled.
                    for (var i = 0; i < that._elements["item"].length; i++) {
                        if (that._elements["item"][i] !== item) {
                            var expanded = getItemExpanded(that._elements["item"][i]);
                            if (expanded) {
                                setItemExpanded(that._elements["item"][i], false);
                            }
                        }
                    }
                }
                setItemExpanded(item, !getItemExpanded(item));

                if (dataLayerEnabled) {
                    var accordionId = that._elements.self.id;
                    var expandedItems = getExpandedItems()
                        .map(function(item) {
                            return getDataLayerId(item);
                        });

                    var uploadPayload = { component: {} };
                    uploadPayload.component[accordionId] = { shownItems: expandedItems };

                    var removePayload = { component: {} };
                    removePayload.component[accordionId] = { shownItems: undefined };

                    dataLayer.push(removePayload);
                    dataLayer.push(uploadPayload);
                }
            }
        }

        /**
         * Sets an item's expanded state based on the provided flag and refreshes its internals.
         *
         * @private
         * @param {HTMLElement} item The item to mark as expanded, or not expanded
         * @param {Boolean} expanded true to mark the item expanded, false otherwise
         * @param {Boolean} keepHash true to keep the hash in the URL, false to update it
         */
        function setItemExpanded(item, expanded, keepHash) {
            if (expanded) {
                item.setAttribute(dataAttributes.item.expanded, "");
                var index = that._elements["item"].indexOf(item);
                if (!keepHash && containerUtils) {
                    containerUtils.updateUrlHash(that, "item", index);
                }
                if (dataLayerEnabled) {
                    dataLayer.push({
                        event: "cmp:show",
                        eventInfo: {
                            path: "component." + getDataLayerId(item)
                        }
                    });
                }

            } else {
                item.removeAttribute(dataAttributes.item.expanded);
                if (!keepHash && containerUtils) {
                    containerUtils.removeUrlHash();
                }
                if (dataLayerEnabled) {
                    dataLayer.push({
                        event: "cmp:hide",
                        eventInfo: {
                            path: "component." + getDataLayerId(item)
                        }
                    });
                }
            }
            refreshItem(item);
        }

        /**
         * Gets an item's expanded state.
         *
         * @private
         * @param {HTMLElement} item The item for checking its expanded state
         * @returns {Boolean} true if the item is expanded, false otherwise
         */
        function getItemExpanded(item) {
            return item && item.dataset && item.dataset["cmpExpanded"] !== undefined;
        }

        /**
         * Refreshes an item based on its expanded state.
         *
         * @private
         * @param {HTMLElement} item The item to refresh
         */
        function refreshItem(item) {
            var expanded = getItemExpanded(item);
            if (expanded) {
                expandItem(item);
            } else {
                collapseItem(item);
            }
        }

        /**
         * Refreshes all items based on their expanded state.
         *
         * @private
         */
        function refreshItems() {
            for (var i = 0; i < that._elements["item"].length; i++) {
                refreshItem(that._elements["item"][i]);
            }
        }

        /**
         * Returns all expanded items.
         *
         * @private
         * @returns {HTMLElement[]} The expanded items
         */
        function getExpandedItems() {
            var expandedItems = [];

            for (var i = 0; i < that._elements["item"].length; i++) {
                var item = that._elements["item"][i];
                var expanded = getItemExpanded(item);
                if (expanded) {
                    expandedItems.push(item);
                }
            }

            return expandedItems;
        }

        /**
         * Annotates the item and its internals with
         * the necessary style and accessibility attributes to indicate it is expanded.
         *
         * @private
         * @param {HTMLElement} item The item to annotate as expanded
         */
        function expandItem(item) {
            var index = that._elements["item"].indexOf(item);
            if (index > -1) {
                var button = that._elements["button"][index];
                var panel = that._elements["panel"][index];
                button.classList.add(cssClasses.button.expanded);
                // used to fix some known screen readers issues in reading the correct state of the 'aria-expanded' attribute
                // e.g. https://bugs.webkit.org/show_bug.cgi?id=210934
                setTimeout(function() {
                    button.setAttribute("aria-expanded", true);
                }, delay);
                panel.classList.add(cssClasses.panel.expanded);
                panel.classList.remove(cssClasses.panel.hidden);
                panel.setAttribute("aria-hidden", false);
            }
        }

        /**
         * Annotates the item and its internals with
         * the necessary style and accessibility attributes to indicate it is not expanded.
         *
         * @private
         * @param {HTMLElement} item The item to annotate as not expanded
         */
        function collapseItem(item) {
            var index = that._elements["item"].indexOf(item);
            if (index > -1) {
                var button = that._elements["button"][index];
                var panel = that._elements["panel"][index];
                button.classList.remove(cssClasses.button.expanded);
                // used to fix some known screen readers issues in reading the correct state of the 'aria-expanded' attribute
                // e.g. https://bugs.webkit.org/show_bug.cgi?id=210934
                setTimeout(function() {
                    button.setAttribute("aria-expanded", false);
                }, delay);
                panel.classList.add(cssClasses.panel.hidden);
                panel.classList.remove(cssClasses.panel.expanded);
                panel.setAttribute("aria-hidden", true);
            }
        }

        /**
         * Focuses the button at the provided index.
         *
         * @private
         * @param {Number} index The index of the button to focus
         */
        function focusButton(index) {
            var button = that._elements["button"][index];
            button.focus();
        }
    }

    /**
     * Reads options data from the Accordion wrapper element, defined via {@code data-cmp-*} data attributes.
     *
     * @private
     * @param {HTMLElement} element The Accordion element to read options data from
     * @returns {Object} The options read from the component data attributes
     */
    function readData(element) {
        var data = element.dataset;
        var options = [];
        var capitalized = IS;
        capitalized = capitalized.charAt(0).toUpperCase() + capitalized.slice(1);
        var reserved = ["is", "hook" + capitalized];

        for (var key in data) {
            if (Object.prototype.hasOwnProperty.call(data, key)) {
                var value = data[key];

                if (key.indexOf(NS) === 0) {
                    key = key.slice(NS.length);
                    key = key.charAt(0).toLowerCase() + key.substring(1);

                    if (reserved.indexOf(key) === -1) {
                        options[key] = value;
                    }
                }
            }
        }

        return options;
    }

    /**
     * Parses the dataLayer string and returns the ID
     *
     * @private
     * @param {HTMLElement} item the accordion item
     * @returns {String} dataLayerId or undefined
     */
    function getDataLayerId(item) {
        if (item) {
            if (item.dataset.cmpDataLayer) {
                return Object.keys(JSON.parse(item.dataset.cmpDataLayer))[0];
            } else {
                return item.id;
            }
        }
        return null;
    }

    /**
     * Document ready handler and DOM mutation observers. Initializes Accordion components as necessary.
     *
     * @private
     */
    function onDocumentReady() {
        dataLayerEnabled = document.body.hasAttribute("data-cmp-data-layer-enabled");
        if (dataLayerEnabled) {
            dataLayerName = document.body.getAttribute("data-cmp-data-layer-name") || "adobeDataLayer";
            dataLayer = window[dataLayerName] = window[dataLayerName] || [];
        }

        var elements = document.querySelectorAll(selectors.self);
        for (var i = 0; i < elements.length; i++) {
            new Accordion({ element: elements[i], options: readData(elements[i]) });
        }

        var MutationObserver = window.MutationObserver || window.WebKitMutationObserver || window.MozMutationObserver;
        var body = document.querySelector("body");
        var observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                // needed for IE
                var nodesArray = [].slice.call(mutation.addedNodes);
                if (nodesArray.length > 0) {
                    nodesArray.forEach(function(addedNode) {
                        if (addedNode.querySelectorAll) {
                            var elementsArray = [].slice.call(addedNode.querySelectorAll(selectors.self));
                            elementsArray.forEach(function(element) {
                                new Accordion({ element: element, options: readData(element) });
                            });
                        }
                    });
                }
            });
        });

        observer.observe(body, {
            subtree: true,
            childList: true,
            characterData: true
        });
    }

    if (document.readyState !== "loading") {
        onDocumentReady();
    } else {
        document.addEventListener("DOMContentLoaded", onDocumentReady);
    }

    if (containerUtils) {
        window.addEventListener("load", containerUtils.scrollToAnchor, false);
    }

}());

/*******************************************************************************
 * Copyright 2018 Adobe
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 ******************************************************************************/

/**
 * Element.matches()
 * https://developer.mozilla.org/enUS/docs/Web/API/Element/matches#Polyfill
 */
if (!Element.prototype.matches) {
    Element.prototype.matches = Element.prototype.msMatchesSelector || Element.prototype.webkitMatchesSelector;
}

// eslint-disable-next-line valid-jsdoc
/**
 * Element.closest()
 * https://developer.mozilla.org/enUS/docs/Web/API/Element/closest#Polyfill
 */
if (!Element.prototype.closest) {
    Element.prototype.closest = function(s) {
        "use strict";
        var el = this;
        if (!document.documentElement.contains(el)) {
            return null;
        }
        do {
            if (el.matches(s)) {
                return el;
            }
            el = el.parentElement || el.parentNode;
        } while (el !== null && el.nodeType === 1);
        return null;
    };
}

/*******************************************************************************
 * Copyright 2018 Adobe
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 ******************************************************************************/
/* global
    CQ
 */
(function() {
    "use strict";

    var containerUtils = window.CQ && window.CQ.CoreComponents && window.CQ.CoreComponents.container && window.CQ.CoreComponents.container.utils ? window.CQ.CoreComponents.container.utils : undefined;
    if (!containerUtils) {
        // eslint-disable-next-line no-console
        console.warn("Tabs: container utilities at window.CQ.CoreComponents.container.utils are not available. This can lead to missing features. Ensure the core.wcm.components.commons.site.container client library is included on the page.");
    }
    var dataLayerEnabled;
    var dataLayer;
    var dataLayerName;

    var NS = "cmp";
    var IS = "tabs";

    var keyCodes = {
        END: 35,
        HOME: 36,
        ARROW_LEFT: 37,
        ARROW_UP: 38,
        ARROW_RIGHT: 39,
        ARROW_DOWN: 40
    };

    var selectors = {
        self: "[data-" + NS + '-is="' + IS + '"]',
        active: {
            tab: "cmp-tabs__tab--active",
            tabpanel: "cmp-tabs__tabpanel--active"
        }
    };

    /**
     * Tabs Configuration
     *
     * @typedef {Object} TabsConfig Represents a Tabs configuration
     * @property {HTMLElement} element The HTMLElement representing the Tabs
     * @property {Object} options The Tabs options
     */

    /**
     * Tabs
     *
     * @class Tabs
     * @classdesc An interactive Tabs component for navigating a list of tabs
     * @param {TabsConfig} config The Tabs configuration
     */
    function Tabs(config) {
        var that = this;

        if (config && config.element) {
            init(config);
        }

        /**
         * Initializes the Tabs
         *
         * @private
         * @param {TabsConfig} config The Tabs configuration
         */
        function init(config) {
            that._config = config;

            // prevents multiple initialization
            config.element.removeAttribute("data-" + NS + "-is");

            cacheElements(config.element);
            that._active = getActiveIndex(that._elements["tab"]);

            if (that._elements.tabpanel) {
                refreshActive();
                bindEvents();
                scrollToDeepLinkIdInTabs();
            }

            if (window.Granite && window.Granite.author && window.Granite.author.MessageChannel) {
                /*
                 * Editor message handling:
                 * - subscribe to "cmp.panelcontainer" message requests sent by the editor frame
                 * - check that the message data panel container type is correct and that the id (path) matches this specific Tabs component
                 * - if so, route the "navigate" operation to enact a navigation of the Tabs based on index data
                 */
                CQ.CoreComponents.MESSAGE_CHANNEL = CQ.CoreComponents.MESSAGE_CHANNEL || new window.Granite.author.MessageChannel("cqauthor", window);
                CQ.CoreComponents.MESSAGE_CHANNEL.subscribeRequestMessage("cmp.panelcontainer", function(message) {
                    if (message.data && message.data.type === "cmp-tabs" && message.data.id === that._elements.self.dataset["cmpPanelcontainerId"]) {
                        if (message.data.operation === "navigate") {
                            navigate(message.data.index);
                        }
                    }
                });
            }
        }

        /**
         * Displays the panel containing the element that corresponds to the deep link in the URI fragment
         * and scrolls the browser to this element.
         */
        function scrollToDeepLinkIdInTabs() {
            if (containerUtils) {
                var deepLinkItemIdx = containerUtils.getDeepLinkItemIdx(that, "tab", "tabpanel");
                if (deepLinkItemIdx > -1) {
                    var deepLinkItem = that._elements["tab"][deepLinkItemIdx];
                    if (deepLinkItem && that._elements["tab"][that._active].id !== deepLinkItem.id) {
                        navigateAndFocusTab(deepLinkItemIdx, true);
                    }
                    var hashId = window.location.hash.substring(1);
                    if (hashId) {
                        var hashItem = document.querySelector("[id='" + hashId + "']");
                        if (hashItem) {
                            hashItem.scrollIntoView();
                        }
                    }
                }
            }
        }

        /**
         * Returns the index of the active tab, if no tab is active returns 0
         *
         * @param {Array} tabs Tab elements
         * @returns {Number} Index of the active tab, 0 if none is active
         */
        function getActiveIndex(tabs) {
            if (tabs) {
                for (var i = 0; i < tabs.length; i++) {
                    if (tabs[i].classList.contains(selectors.active.tab)) {
                        return i;
                    }
                }
            }
            return 0;
        }

        /**
         * Caches the Tabs elements as defined via the {@code data-tabs-hook="ELEMENT_NAME"} markup API
         *
         * @private
         * @param {HTMLElement} wrapper The Tabs wrapper element
         */
        function cacheElements(wrapper) {
            that._elements = {};
            that._elements.self = wrapper;
            var hooks = that._elements.self.querySelectorAll("[data-" + NS + "-hook-" + IS + "]");

            for (var i = 0; i < hooks.length; i++) {
                var hook = hooks[i];
                if (hook.closest("." + NS + "-" + IS) === that._elements.self) { // only process own tab elements
                    var capitalized = IS;
                    capitalized = capitalized.charAt(0).toUpperCase() + capitalized.slice(1);
                    var key = hook.dataset[NS + "Hook" + capitalized];
                    if (that._elements[key]) {
                        if (!Array.isArray(that._elements[key])) {
                            var tmp = that._elements[key];
                            that._elements[key] = [tmp];
                        }
                        that._elements[key].push(hook);
                    } else {
                        that._elements[key] = hook;
                    }
                }
            }
        }

        /**
         * Binds Tabs event handling
         *
         * @private
         */
        function bindEvents() {
            window.addEventListener("hashchange", scrollToDeepLinkIdInTabs, false);
            var tabs = that._elements["tab"];
            if (tabs) {
                for (var i = 0; i < tabs.length; i++) {
                    (function(index) {
                        tabs[i].addEventListener("click", function(event) {
                            navigateAndFocusTab(index);
                        });
                        tabs[i].addEventListener("keydown", function(event) {
                            onKeyDown(event);
                        });
                    })(i);
                }
            }
        }

        /**
         * Handles tab keydown events
         *
         * @private
         * @param {Object} event The keydown event
         */
        function onKeyDown(event) {
            var index = that._active;
            var lastIndex = that._elements["tab"].length - 1;

            switch (event.keyCode) {
                case keyCodes.ARROW_LEFT:
                case keyCodes.ARROW_UP:
                    event.preventDefault();
                    if (index > 0) {
                        navigateAndFocusTab(index - 1);
                    }
                    break;
                case keyCodes.ARROW_RIGHT:
                case keyCodes.ARROW_DOWN:
                    event.preventDefault();
                    if (index < lastIndex) {
                        navigateAndFocusTab(index + 1);
                    }
                    break;
                case keyCodes.HOME:
                    event.preventDefault();
                    navigateAndFocusTab(0);
                    break;
                case keyCodes.END:
                    event.preventDefault();
                    navigateAndFocusTab(lastIndex);
                    break;
                default:
                    return;
            }
        }

        /**
         * Refreshes the tab markup based on the current {@code Tabs#_active} index
         *
         * @private
         */
        function refreshActive() {
            var tabpanels = that._elements["tabpanel"];
            var tabs = that._elements["tab"];

            if (tabpanels) {
                if (Array.isArray(tabpanels)) {
                    for (var i = 0; i < tabpanels.length; i++) {
                        if (i === parseInt(that._active)) {
                            tabpanels[i].classList.add(selectors.active.tabpanel);
                            tabpanels[i].removeAttribute("aria-hidden");
                            tabs[i].classList.add(selectors.active.tab);
                            tabs[i].setAttribute("aria-selected", true);
                            tabs[i].setAttribute("tabindex", "0");
                        } else {
                            tabpanels[i].classList.remove(selectors.active.tabpanel);
                            tabpanels[i].setAttribute("aria-hidden", true);
                            tabs[i].classList.remove(selectors.active.tab);
                            tabs[i].setAttribute("aria-selected", false);
                            tabs[i].setAttribute("tabindex", "-1");
                        }
                    }
                } else {
                    // only one tab
                    tabpanels.classList.add(selectors.active.tabpanel);
                    tabs.classList.add(selectors.active.tab);
                }
            }
        }

        /**
         * Focuses the element and prevents scrolling the element into view
         *
         * @param {HTMLElement} element Element to focus
         */
        function focusWithoutScroll(element) {
            var x = window.scrollX || window.pageXOffset;
            var y = window.scrollY || window.pageYOffset;
            element.focus();
            window.scrollTo(x, y);
        }

        /**
         * Navigates to the tab at the provided index
         *
         * @private
         * @param {Number} index The index of the tab to navigate to
         */
        function navigate(index) {
            that._active = index;
            refreshActive();
        }

        /**
         * Navigates to the item at the provided index and ensures the active tab gains focus
         *
         * @private
         * @param {Number} index The index of the item to navigate to
         * @param {Boolean} keepHash true to keep the hash in the URL, false to update it
         */
        function navigateAndFocusTab(index, keepHash) {
            var exActive = that._active;
            if (!keepHash && containerUtils) {
                containerUtils.updateUrlHash(that, "tab", index);
            }
            navigate(index);
            focusWithoutScroll(that._elements["tab"][index]);

            if (dataLayerEnabled) {

                var activeItem = getDataLayerId(that._elements.tabpanel[index]);
                var exActiveItem = getDataLayerId(that._elements.tabpanel[exActive]);

                dataLayer.push({
                    event: "cmp:show",
                    eventInfo: {
                        path: "component." + activeItem
                    }
                });

                dataLayer.push({
                    event: "cmp:hide",
                    eventInfo: {
                        path: "component." + exActiveItem
                    }
                });

                var tabsId = that._elements.self.id;
                var uploadPayload = { component: {} };
                uploadPayload.component[tabsId] = { shownItems: [activeItem] };

                var removePayload = { component: {} };
                removePayload.component[tabsId] = { shownItems: undefined };

                dataLayer.push(removePayload);
                dataLayer.push(uploadPayload);
            }
        }
    }

    /**
     * Reads options data from the Tabs wrapper element, defined via {@code data-cmp-*} data attributes
     *
     * @private
     * @param {HTMLElement} element The Tabs element to read options data from
     * @returns {Object} The options read from the component data attributes
     */
    function readData(element) {
        var data = element.dataset;
        var options = [];
        var capitalized = IS;
        capitalized = capitalized.charAt(0).toUpperCase() + capitalized.slice(1);
        var reserved = ["is", "hook" + capitalized];

        for (var key in data) {
            if (Object.prototype.hasOwnProperty.call(data, key)) {
                var value = data[key];

                if (key.indexOf(NS) === 0) {
                    key = key.slice(NS.length);
                    key = key.charAt(0).toLowerCase() + key.substring(1);

                    if (reserved.indexOf(key) === -1) {
                        options[key] = value;
                    }
                }
            }
        }

        return options;
    }

    /**
     * Parses the dataLayer string and returns the ID
     *
     * @private
     * @param {HTMLElement} item the accordion item
     * @returns {String} dataLayerId or undefined
     */
    function getDataLayerId(item) {
        if (item) {
            if (item.dataset.cmpDataLayer) {
                return Object.keys(JSON.parse(item.dataset.cmpDataLayer))[0];
            } else {
                return item.id;
            }
        }
        return null;
    }

    /**
     * Document ready handler and DOM mutation observers. Initializes Tabs components as necessary.
     *
     * @private
     */
    function onDocumentReady() {
        dataLayerEnabled = document.body.hasAttribute("data-cmp-data-layer-enabled");
        if (dataLayerEnabled) {
            dataLayerName = document.body.getAttribute("data-cmp-data-layer-name") || "adobeDataLayer";
            dataLayer = window[dataLayerName] = window[dataLayerName] || [];
        }

        var elements = document.querySelectorAll(selectors.self);
        for (var i = 0; i < elements.length; i++) {
            new Tabs({ element: elements[i], options: readData(elements[i]) });
        }

        var MutationObserver = window.MutationObserver || window.WebKitMutationObserver || window.MozMutationObserver;
        var body = document.querySelector("body");
        var observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                // needed for IE
                var nodesArray = [].slice.call(mutation.addedNodes);
                if (nodesArray.length > 0) {
                    nodesArray.forEach(function(addedNode) {
                        if (addedNode.querySelectorAll) {
                            var elementsArray = [].slice.call(addedNode.querySelectorAll(selectors.self));
                            elementsArray.forEach(function(element) {
                                new Tabs({ element: element, options: readData(element) });
                            });
                        }
                    });
                }
            });
        });

        observer.observe(body, {
            subtree: true,
            childList: true,
            characterData: true
        });
    }

    if (document.readyState !== "loading") {
        onDocumentReady();
    } else {
        document.addEventListener("DOMContentLoaded", onDocumentReady);
    }

    if (containerUtils) {
        window.addEventListener("load", containerUtils.scrollToAnchor, false);
    }

}());

/*******************************************************************************
 * Copyright 2022 Adobe
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 ******************************************************************************/
(function(document) {
    "use strict";

    window.CMP = window.CMP || {};
    window.CMP.utils = (function() {
        var NS = "cmp";

        /**
         * Reads options data from the Component wrapper element, defined via {@code data-cmp-*} data attributes
         *
         * @param {HTMLElement} element The component element to read options data from
         * @param {String} is The component identifier
         * @returns {String[]} The options read from the component data attributes
         */
        var readData = function(element, is) {
            var data = element.dataset;
            var options = [];
            var capitalized = is;
            capitalized = capitalized.charAt(0).toUpperCase() + capitalized.slice(1);
            var reserved = ["is", "hook" + capitalized];

            for (var key in data) {
                if (Object.prototype.hasOwnProperty.call(data, key)) {
                    var value = data[key];

                    if (key.indexOf(NS) === 0) {
                        key = key.slice(NS.length);
                        key = key.charAt(0).toLowerCase() + key.substring(1);

                        if (reserved.indexOf(key) === -1) {
                            options[key] = value;
                        }
                    }
                }
            }
            return options;
        };

        /**
         * Set up the final properties of a component by evaluating the transform function or fall back to the default value on demand
         * @param {String[]} options the options to transform
         * @param {Object} properties object of properties of property functions
         * @returns {Object} transformed properties
         */
        var setupProperties = function(options, properties) {
            var transformedProperties = {};

            for (var key in properties) {
                if (Object.prototype.hasOwnProperty.call(properties, key)) {
                    var property = properties[key];
                    if (options && options[key] != null) {
                        if (property && typeof property.transform === "function") {
                            transformedProperties[key] = property.transform(options[key]);
                        } else {
                            transformedProperties[key] = options[key];
                        }
                    } else {
                        transformedProperties[key] = properties[key]["default"];
                    }
                }
            }
            return transformedProperties;
        };


        return {
            readData: readData,
            setupProperties: setupProperties
        };
    }());
}(window.document));

/*******************************************************************************
 * Copyright 2018 Adobe
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 ******************************************************************************/
(function() {
    "use strict";

    var containerUtils = window.CQ && window.CQ.CoreComponents && window.CQ.CoreComponents.container && window.CQ.CoreComponents.container.utils ? window.CQ.CoreComponents.container.utils : undefined;
    if (!containerUtils) {
        // eslint-disable-next-line no-console
        console.warn("Tabs: container utilities at window.CQ.CoreComponents.container.utils are not available. This can lead to missing features. Ensure the core.wcm.components.commons.site.container client library is included on the page.");
    }
    var dataLayerEnabled;
    var dataLayer;
    var dataLayerName;

    var NS = "cmp";
    var IS = "carousel";

    var keyCodes = {
        SPACE: 32,
        END: 35,
        HOME: 36,
        ARROW_LEFT: 37,
        ARROW_UP: 38,
        ARROW_RIGHT: 39,
        ARROW_DOWN: 40
    };

    var selectors = {
        self: "[data-" + NS + '-is="' + IS + '"]'
    };

    var properties = {
        /**
         * Determines whether the Carousel will automatically transition between slides
         *
         * @memberof Carousel
         * @type {Boolean}
         * @default false
         */
        "autoplay": {
            "default": false,
            "transform": function(value) {
                return !(value === null || typeof value === "undefined");
            }
        },
        /**
         * Duration (in milliseconds) before automatically transitioning to the next slide
         *
         * @memberof Carousel
         * @type {Number}
         * @default 5000
         */
        "delay": {
            "default": 5000,
            "transform": function(value) {
                value = parseFloat(value);
                return !isNaN(value) ? value : null;
            }
        },
        /**
         * Determines whether automatic pause on hovering the carousel is disabled
         *
         * @memberof Carousel
         * @type {Boolean}
         * @default false
         */
        "autopauseDisabled": {
            "default": false,
            "transform": function(value) {
                return !(value === null || typeof value === "undefined");
            }
        }
    };

    /**
     * Carousel Configuration
     *
     * @typedef {Object} CarouselConfig Represents a Carousel configuration
     * @property {HTMLElement} element The HTMLElement representing the Carousel
     * @property {*[]} options The Carousel options
     */

    /**
     * Carousel
     *
     * @class Carousel
     * @classdesc An interactive Carousel component for navigating a list of generic items
     * @param {CarouselConfig} config The Carousel configuration
     */
    function Carousel(config) {
        var that = this;

        if (config && config.element) {
            init(config);
        }

        /**
         * Initializes the Carousel
         *
         * @private
         * @param {CarouselConfig} config The Carousel configuration
         */
        function init(config) {
            that._config = config;

            // prevents multiple initialization
            config.element.removeAttribute("data-" + NS + "-is");

            setupProperties(config.options);
            cacheElements(config.element);

            that._active = 0;
            that._paused = false;

            if (that._elements.item) {
                initializeActive();
                bindEvents();
                resetAutoplayInterval();
                refreshPlayPauseActions();
                scrollToDeepLinkIdInCarousel();
            }

            // TODO: This section is only relevant in edit mode and should move to the editor clientLib
            if (window.Granite && window.Granite.author && window.Granite.author.MessageChannel) {
                /*
                 * Editor message handling:
                 * - subscribe to "cmp.panelcontainer" message requests sent by the editor frame
                 * - check that the message data panel container type is correct and that the id (path) matches this specific Carousel component
                 * - if so, route the "navigate" operation to enact a navigation of the Carousel based on index data
                 */
                window.CQ = window.CQ || {};
                window.CQ.CoreComponents = window.CQ.CoreComponents || {};
                window.CQ.CoreComponents.MESSAGE_CHANNEL = window.CQ.CoreComponents.MESSAGE_CHANNEL || new window.Granite.author.MessageChannel("cqauthor", window);
                window.CQ.CoreComponents.MESSAGE_CHANNEL.subscribeRequestMessage("cmp.panelcontainer", function(message) {
                    if (message.data && message.data.type === "cmp-carousel" && message.data.id === that._elements.self.dataset["cmpPanelcontainerId"]) {
                        if (message.data.operation === "navigate") {
                            navigate(message.data.index);
                        }
                    }
                });
            }
        }

        /**
         * Displays the slide containing the element that corresponds to the deep link in the URI fragment
         * and scrolls the browser to this element.
         */
        function scrollToDeepLinkIdInCarousel() {
            if (containerUtils) {
                var deepLinkItemIdx = containerUtils.getDeepLinkItemIdx(that, "item", "item");
                if (deepLinkItemIdx > -1) {
                    var deepLinkItem = that._elements["item"][deepLinkItemIdx];
                    if (deepLinkItem && that._elements["item"][that._active].id !== deepLinkItem.id) {
                        navigateAndFocusIndicator(deepLinkItemIdx, true);
                        // pause the carousel auto-rotation
                        pause();
                    }
                    var hashId = window.location.hash.substring(1);
                    if (hashId) {
                        var hashItem = document.querySelector("[id='" + hashId + "']");
                        if (hashItem) {
                            hashItem.scrollIntoView();
                        }
                    }
                }
            }
        }

        /**
         * Caches the Carousel elements as defined via the {@code data-carousel-hook="ELEMENT_NAME"} markup API
         *
         * @private
         * @param {HTMLElement} wrapper The Carousel wrapper element
         */
        function cacheElements(wrapper) {
            that._elements = {};
            that._elements.self = wrapper;
            var hooks = that._elements.self.querySelectorAll("[data-" + NS + "-hook-" + IS + "]");

            for (var i = 0; i < hooks.length; i++) {
                var hook = hooks[i];
                var capitalized = IS;
                capitalized = capitalized.charAt(0).toUpperCase() + capitalized.slice(1);
                var key = hook.dataset[NS + "Hook" + capitalized];
                if (that._elements[key]) {
                    if (!Array.isArray(that._elements[key])) {
                        var tmp = that._elements[key];
                        that._elements[key] = [tmp];
                    }
                    that._elements[key].push(hook);
                } else {
                    that._elements[key] = hook;
                }
            }
        }

        /**
         * Sets up properties for the Carousel based on the passed options.
         *
         * @private
         * @param {Object} options The Carousel options
         */
        function setupProperties(options) {
            that._properties = {};

            for (var key in properties) {
                if (Object.prototype.hasOwnProperty.call(properties, key)) {
                    var property = properties[key];
                    var value = null;

                    if (options && options[key] != null) {
                        value = options[key];

                        // transform the provided option
                        if (property && typeof property.transform === "function") {
                            value = property.transform(value);
                        }
                    }

                    if (value === null) {
                        // value still null, take the property default
                        value = properties[key]["default"];
                    }

                    that._properties[key] = value;
                }
            }
        }

        /**
         * Binds Carousel event handling
         *
         * @private
         */
        function bindEvents() {
            window.addEventListener("hashchange", scrollToDeepLinkIdInCarousel, false);
            if (that._elements["previous"]) {
                that._elements["previous"].addEventListener("click", function() {
                    var index = getPreviousIndex();
                    navigate(index);
                    if (dataLayerEnabled) {
                        dataLayer.push({
                            event: "cmp:show",
                            eventInfo: {
                                path: "component." + getDataLayerId(that._elements.item[index])
                            }
                        });
                    }
                });
            }

            if (that._elements["next"]) {
                that._elements["next"].addEventListener("click", function() {
                    var index = getNextIndex();
                    navigate(index);
                    if (dataLayerEnabled) {
                        dataLayer.push({
                            event: "cmp:show",
                            eventInfo: {
                                path: "component." + getDataLayerId(that._elements.item[index])
                            }
                        });
                    }
                });
            }

            var indicators = that._elements["indicator"];
            if (indicators) {
                for (var i = 0; i < indicators.length; i++) {
                    (function(index) {
                        indicators[i].addEventListener("click", function(event) {
                            navigateAndFocusIndicator(index);
                            // pause the carousel auto-rotation
                            pause();
                        });
                    })(i);
                }
            }

            if (that._elements["pause"]) {
                if (that._properties.autoplay) {
                    that._elements["pause"].addEventListener("click", onPauseClick);
                }
            }

            if (that._elements["play"]) {
                if (that._properties.autoplay) {
                    that._elements["play"].addEventListener("click", onPlayClick);
                }
            }

            that._elements.self.addEventListener("keydown", onKeyDown);

            if (!that._properties.autopauseDisabled) {
                that._elements.self.addEventListener("mouseenter", onMouseEnter);
                that._elements.self.addEventListener("mouseleave", onMouseLeave);
            }

            // for accessibility we pause animation when a element get focused
            var items = that._elements["item"];
            if (items) {
                for (var j = 0; j < items.length; j++) {
                    items[j].addEventListener("focusin", onMouseEnter);
                    items[j].addEventListener("focusout", onMouseLeave);
                }
            }
        }

        /**
         * Handles carousel keydown events
         *
         * @private
         * @param {Object} event The keydown event
         */
        function onKeyDown(event) {
            var index = that._active;
            var lastIndex = that._elements["indicator"].length - 1;

            switch (event.keyCode) {
                case keyCodes.ARROW_LEFT:
                case keyCodes.ARROW_UP:
                    event.preventDefault();
                    if (index > 0) {
                        navigateAndFocusIndicator(index - 1);
                    }
                    break;
                case keyCodes.ARROW_RIGHT:
                case keyCodes.ARROW_DOWN:
                    event.preventDefault();
                    if (index < lastIndex) {
                        navigateAndFocusIndicator(index + 1);
                    }
                    break;
                case keyCodes.HOME:
                    event.preventDefault();
                    navigateAndFocusIndicator(0);
                    break;
                case keyCodes.END:
                    event.preventDefault();
                    navigateAndFocusIndicator(lastIndex);
                    break;
                case keyCodes.SPACE:
                    if (that._properties.autoplay && (event.target !== that._elements["previous"] && event.target !== that._elements["next"])) {
                        event.preventDefault();
                        if (!that._paused) {
                            pause();
                        } else {
                            play();
                        }
                    }
                    if (event.target === that._elements["pause"]) {
                        that._elements["play"].focus();
                    }
                    if (event.target === that._elements["play"]) {
                        that._elements["pause"].focus();
                    }
                    break;
                default:
                    return;
            }
        }

        /**
         * Handles carousel mouseenter events
         *
         * @private
         * @param {Object} event The mouseenter event
         */
        function onMouseEnter(event) {
            clearAutoplayInterval();
        }

        /**
         * Handles carousel mouseleave events
         *
         * @private
         * @param {Object} event The mouseleave event
         */
        function onMouseLeave(event) {
            resetAutoplayInterval();
        }

        /**
         * Handles pause element click events
         *
         * @private
         * @param {Object} event The click event
         */
        function onPauseClick(event) {
            pause();
            that._elements["play"].focus();
        }

        /**
         * Handles play element click events
         *
         * @private
         * @param {Object} event The click event
         */
        function onPlayClick() {
            play();
            that._elements["pause"].focus();
        }

        /**
         * Pauses the playing of the Carousel. Sets {@code Carousel#_paused} marker.
         * Only relevant when autoplay is enabled
         *
         * @private
         */
        function pause() {
            that._paused = true;
            clearAutoplayInterval();
            refreshPlayPauseActions();
        }

        /**
         * Enables the playing of the Carousel. Sets {@code Carousel#_paused} marker.
         * Only relevant when autoplay is enabled
         *
         * @private
         */
        function play() {
            that._paused = false;

            // If the Carousel is hovered, don't begin auto transitioning until the next mouse leave event
            var hovered = false;
            if (that._elements.self.parentElement) {
                hovered = that._elements.self.parentElement.querySelector(":hover") === that._elements.self;
            }
            if (that._properties.autopauseDisabled || !hovered) {
                resetAutoplayInterval();
            }

            refreshPlayPauseActions();
        }

        /**
         * Refreshes the play/pause action markup based on the {@code Carousel#_paused} state
         *
         * @private
         */
        function refreshPlayPauseActions() {
            setActionDisabled(that._elements["pause"], that._paused);
            setActionDisabled(that._elements["play"], !that._paused);
        }

        /**
         * Initialize {@code Carousel#_active} based on the active item of the carousel.
         */
        function initializeActive() {
            var items = that._elements["item"];
            if (items && Array.isArray(items)) {
                for (var i = 0; i < items.length; i++) {
                    if (items[i].classList.contains("cmp-carousel__item--active")) {
                        that._active = i;
                        break;
                    }
                }
            }
        }

        /**
         * Refreshes the item markup based on the current {@code Carousel#_active} index
         *
         * @private
         */
        function refreshActive() {
            var items = that._elements["item"];
            var indicators = that._elements["indicator"];

            if (items) {
                if (Array.isArray(items)) {
                    for (var i = 0; i < items.length; i++) {
                        if (i === parseInt(that._active)) {
                            items[i].classList.add("cmp-carousel__item--active");
                            items[i].removeAttribute("aria-hidden");
                            indicators[i].classList.add("cmp-carousel__indicator--active");
                            indicators[i].setAttribute("aria-selected", true);
                            indicators[i].setAttribute("tabindex", "0");
                        } else {
                            items[i].classList.remove("cmp-carousel__item--active");
                            items[i].setAttribute("aria-hidden", true);
                            indicators[i].classList.remove("cmp-carousel__indicator--active");
                            indicators[i].setAttribute("aria-selected", false);
                            indicators[i].setAttribute("tabindex", "-1");
                        }
                    }
                } else {
                    // only one item
                    items.classList.add("cmp-carousel__item--active");
                    indicators.classList.add("cmp-carousel__indicator--active");
                }
            }
        }

        /**
         * Focuses the element and prevents scrolling the element into view
         *
         * @param {HTMLElement} element Element to focus
         */
        function focusWithoutScroll(element) {
            var x = window.scrollX || window.pageXOffset;
            var y = window.scrollY || window.pageYOffset;
            element.focus();
            window.scrollTo(x, y);
        }

        /**
         * Retrieves the next active index, with looping
         *
         * @private
         * @returns {Number} Index of the next carousel item
         */
        function getNextIndex() {
            return that._active === (that._elements["item"].length - 1) ? 0 : that._active + 1;
        }

        /**
         * Retrieves the previous active index, with looping
         *
         * @private
         * @returns {Number} Index of the previous carousel item
         */
        function getPreviousIndex() {
            return that._active === 0 ? (that._elements["item"].length - 1) : that._active - 1;
        }

        /**
         * Navigates to the item at the provided index
         *
         * @private
         * @param {Number} index The index of the item to navigate to
         * @param {Boolean} keepHash true to keep the hash in the URL, false to update it
         */
        function navigate(index, keepHash) {
            if (index < 0 || index > (that._elements["item"].length - 1)) {
                return;
            }

            that._active = index;
            refreshActive();

            if (!keepHash && containerUtils) {
                containerUtils.updateUrlHash(that, "item", index);
            }

            if (dataLayerEnabled) {
                var carouselId = that._elements.self.id;
                var activeItem = getDataLayerId(that._elements.item[index]);
                var updatePayload = { component: {} };
                updatePayload.component[carouselId] = { shownItems: [activeItem] };

                var removePayload = { component: {} };
                removePayload.component[carouselId] = { shownItems: undefined };

                dataLayer.push(removePayload);
                dataLayer.push(updatePayload);
            }

            // reset the autoplay transition interval following navigation, if not already hovering the carousel
            if (that._elements.self.parentElement) {
                if (that._elements.self.parentElement.querySelector(":hover") !== that._elements.self) {
                    resetAutoplayInterval();
                }
            }
        }

        /**
         * Navigates to the item at the provided index and ensures the active indicator gains focus
         *
         * @private
         * @param {Number} index The index of the item to navigate to
         * @param {Boolean} keepHash true to keep the hash in the URL, false to update it
         */
        function navigateAndFocusIndicator(index, keepHash) {
            navigate(index, keepHash);
            focusWithoutScroll(that._elements["indicator"][index]);

            if (dataLayerEnabled) {
                dataLayer.push({
                    event: "cmp:show",
                    eventInfo: {
                        path: "component." + getDataLayerId(that._elements.item[index])
                    }
                });
            }
        }

        /**
         * Starts/resets automatic slide transition interval
         *
         * @private
         */
        function resetAutoplayInterval() {
            if (that._paused || !that._properties.autoplay) {
                return;
            }
            clearAutoplayInterval();
            that._autoplayIntervalId = window.setInterval(function() {
                if (document.visibilityState && document.hidden) {
                    return;
                }
                var indicators = that._elements["indicators"];
                if (indicators !== document.activeElement && indicators.contains(document.activeElement)) {
                    // if an indicator has focus, ensure we switch focus following navigation
                    navigateAndFocusIndicator(getNextIndex(), true);
                } else {
                    navigate(getNextIndex(), true);
                }
            }, that._properties.delay);
        }

        /**
         * Clears/pauses automatic slide transition interval
         *
         * @private
         */
        function clearAutoplayInterval() {
            window.clearInterval(that._autoplayIntervalId);
            that._autoplayIntervalId = null;
        }

        /**
         * Sets the disabled state for an action and toggles the appropriate CSS classes
         *
         * @private
         * @param {HTMLElement} action Action to disable
         * @param {Boolean} [disable] {@code true} to disable, {@code false} to enable
         */
        function setActionDisabled(action, disable) {
            if (!action) {
                return;
            }
            if (disable !== false) {
                action.disabled = true;
                action.classList.add("cmp-carousel__action--disabled");
            } else {
                action.disabled = false;
                action.classList.remove("cmp-carousel__action--disabled");
            }
        }
    }

    /**
     * Parses the dataLayer string and returns the ID
     *
     * @private
     * @param {HTMLElement} item the accordion item
     * @returns {String} dataLayerId or undefined
     */
    function getDataLayerId(item) {
        if (item) {
            if (item.dataset.cmpDataLayer) {
                return Object.keys(JSON.parse(item.dataset.cmpDataLayer))[0];
            } else {
                return item.id;
            }
        }
        return null;
    }

    /**
     * Document ready handler and DOM mutation observers. Initializes Carousel components as necessary.
     *
     * @private
     */
    function onDocumentReady() {
        dataLayerEnabled = document.body.hasAttribute("data-cmp-data-layer-enabled");
        if (dataLayerEnabled) {
            dataLayerName = document.body.getAttribute("data-cmp-data-layer-name") || "adobeDataLayer";
            dataLayer = window[dataLayerName] = window[dataLayerName] || [];
        }

        var elements = document.querySelectorAll(selectors.self);
        for (var i = 0; i < elements.length; i++) {
            new Carousel({ element: elements[i], options: CMP.utils.readData(elements[i], IS) });
        }

        var MutationObserver = window.MutationObserver || window.WebKitMutationObserver || window.MozMutationObserver;
        var body = document.querySelector("body");
        var observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                // needed for IE
                var nodesArray = [].slice.call(mutation.addedNodes);
                if (nodesArray.length > 0) {
                    nodesArray.forEach(function(addedNode) {
                        if (addedNode.querySelectorAll) {
                            var elementsArray = [].slice.call(addedNode.querySelectorAll(selectors.self));
                            elementsArray.forEach(function(element) {
                                new Carousel({ element: element, options: CMP.utils.readData(element, IS) });
                            });
                        }
                    });
                }
            });
        });

        observer.observe(body, {
            subtree: true,
            childList: true,
            characterData: true
        });
    }

    var documentReady = document.readyState !== "loading" ? Promise.resolve() : new Promise(function(resolve) {
        document.addEventListener("DOMContentLoaded", resolve);
    });
    Promise.all([documentReady]).then(onDocumentReady);

    if (containerUtils) {
        window.addEventListener("load", containerUtils.scrollToAnchor, false);
    }

}());

/*******************************************************************************
 * Copyright 2017 Adobe
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 ******************************************************************************/
if (window.Element && !Element.prototype.closest) {
    // eslint valid-jsdoc: "off"
    Element.prototype.closest =
        function(s) {
            "use strict";
            var matches = (this.document || this.ownerDocument).querySelectorAll(s);
            var el      = this;
            var i;
            do {
                i = matches.length;
                while (--i >= 0 && matches.item(i) !== el) {
                    // continue
                }
            } while ((i < 0) && (el = el.parentElement));
            return el;
        };
}

if (window.Element && !Element.prototype.matches) {
    Element.prototype.matches =
        Element.prototype.matchesSelector ||
        Element.prototype.mozMatchesSelector ||
        Element.prototype.msMatchesSelector ||
        Element.prototype.oMatchesSelector ||
        Element.prototype.webkitMatchesSelector ||
        function(s) {
            "use strict";
            var matches = (this.document || this.ownerDocument).querySelectorAll(s);
            var i       = matches.length;
            while (--i >= 0 && matches.item(i) !== this) {
                // continue
            }
            return i > -1;
        };
}

if (!Object.assign) {
    Object.assign = function(target, varArgs) { // .length of function is 2
        "use strict";
        if (target === null) {
            throw new TypeError("Cannot convert undefined or null to object");
        }

        var to = Object(target);

        for (var index = 1; index < arguments.length; index++) {
            var nextSource = arguments[index];

            if (nextSource !== null) {
                for (var nextKey in nextSource) {
                    if (Object.prototype.hasOwnProperty.call(nextSource, nextKey)) {
                        to[nextKey] = nextSource[nextKey];
                    }
                }
            }
        }
        return to;
    };
}

(function(arr) {
    "use strict";
    arr.forEach(function(item) {
        if (Object.prototype.hasOwnProperty.call(item, "remove")) {
            return;
        }
        Object.defineProperty(item, "remove", {
            configurable: true,
            enumerable: true,
            writable: true,
            value: function remove() {
                this.parentNode.removeChild(this);
            }
        });
    });
})([Element.prototype, CharacterData.prototype, DocumentType.prototype]);

/*******************************************************************************
 * Copyright 2022 Adobe
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 ******************************************************************************/
(function(document) {
    "use strict";

    window.CMP = window.CMP || {};
    window.CMP.utils = (function() {
        var NS = "cmp";

        /**
         * Reads options data from the Component wrapper element, defined via {@code data-cmp-*} data attributes
         *
         * @param {HTMLElement} element The component element to read options data from
         * @param {String} is The component identifier
         * @returns {String[]} The options read from the component data attributes
         */
        var readData = function(element, is) {
            var data = element.dataset;
            var options = [];
            var capitalized = is;
            capitalized = capitalized.charAt(0).toUpperCase() + capitalized.slice(1);
            var reserved = ["is", "hook" + capitalized];

            for (var key in data) {
                if (Object.prototype.hasOwnProperty.call(data, key)) {
                    var value = data[key];

                    if (key.indexOf(NS) === 0) {
                        key = key.slice(NS.length);
                        key = key.charAt(0).toLowerCase() + key.substring(1);

                        if (reserved.indexOf(key) === -1) {
                            options[key] = value;
                        }
                    }
                }
            }
            return options;
        };

        /**
         * Set up the final properties of a component by evaluating the transform function or fall back to the default value on demand
         * @param {String[]} options the options to transform
         * @param {Object} properties object of properties of property functions
         * @returns {Object} transformed properties
         */
        var setupProperties = function(options, properties) {
            var transformedProperties = {};

            for (var key in properties) {
                if (Object.prototype.hasOwnProperty.call(properties, key)) {
                    var property = properties[key];
                    if (options && options[key] != null) {
                        if (property && typeof property.transform === "function") {
                            transformedProperties[key] = property.transform(options[key]);
                        } else {
                            transformedProperties[key] = options[key];
                        }
                    } else {
                        transformedProperties[key] = properties[key]["default"];
                    }
                }
            }
            return transformedProperties;
        };


        return {
            readData: readData,
            setupProperties: setupProperties
        };
    }());
}(window.document));

/*******************************************************************************
 * Copyright 2022 Adobe
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 ******************************************************************************/
(function(document) {
    "use strict";

    window.CMP = window.CMP || {};
    window.CMP.image = window.CMP.image || {};
    window.CMP.image.dynamicMedia = (function() {
        var autoSmartCrops = {};
        var SRC_URI_TEMPLATE_WIDTH_VAR = "{.width}";
        var SRC_URI_TEMPLATE_DPR_VAR = "{dpr}";
        var SRC_URI_DPR_OFF = "dpr=off";
        var SRC_URI_DPR_ON = "dpr=on,{dpr}";
        var dpr = window.devicePixelRatio || 1;
        var config = {
            minWidth: 20
        };

        /**
         * get auto smart crops from dm
         * @param {String} src the src uri
         * @returns {{}} the smart crop json object
         */
        var getAutoSmartCrops = function(src) {
            var request = new XMLHttpRequest();
            var url = src.split(SRC_URI_TEMPLATE_WIDTH_VAR)[0] + "?req=set,json";
            request.open("GET", url, false);
            request.onload = function() {
                if (request.status >= 200 && request.status < 400) {
                    // success status
                    var responseText = request.responseText;
                    var rePayload = new RegExp(/^(?:\/\*jsonp\*\/)?\s*([^()]+)\(([\s\S]+),\s*"[0-9]*"\);?$/gmi);
                    var rePayloadJSON = new RegExp(/^{[\s\S]*}$/gmi);
                    var resPayload = rePayload.exec(responseText);
                    var payload;
                    if (resPayload) {
                        var payloadStr = resPayload[2];
                        if (rePayloadJSON.test(payloadStr)) {
                            payload = JSON.parse(payloadStr);
                        }

                    }
                    // check "relation" - only in case of smartcrop preset
                    if (payload && payload.set.relation && payload.set.relation.length > 0) {
                        for (var i = 0; i < payload.set.relation.length; i++) {
                            autoSmartCrops[parseInt(payload.set.relation[i].userdata.SmartCropWidth)] =
                                ":" + payload.set.relation[i].userdata.SmartCropDef;
                        }
                    }
                } else {
                    // error status
                }
            };
            request.send();
            return autoSmartCrops;
        };

        /**
         * Build and return the srcset value based on the available auto smart crops
         * @param {String} src the src uri
         * @param {Object} smartCrops the smart crops object
         * @returns {String} the srcset
         */
        var getSrcSet = function(src, smartCrops) {
            var srcset;
            var keys = Object.keys(smartCrops);
            if (keys.length > 0) {
                srcset = [];
                for (var key in autoSmartCrops) {
                    srcset.push(src.replace(SRC_URI_TEMPLATE_WIDTH_VAR, smartCrops[key]) + " " + key + "w");
                }
            }
            return  srcset.join(",");
        };

        /**
         * Get the optimal width based on the available sizes
         * @param {[Number]} sizes the available sizes
         * @param {Number} width the element width
         * @returns {String} the optimal width
         */
        function getOptimalWidth(sizes, width) {
            var len = sizes.length;
            var key = 0;

            while ((key < len - 1) && (sizes[key] < width)) {
                key++;
            }

            return sizes[key] !== undefined ? sizes[key].toString() : width;
        }

        /**
         * Get the width of an element or parent element if the width is smaller than the minimum width
         * @param {HTMLElement} component the image component
         * @param {HTMLElement | Node} parent the parent element
         * @returns {Number} the width of the element
         */
        var getWidth = function(component, parent) {
            var width = component.offsetWidth;
            while (width < config.minWidth && parent && !component._autoWidth) {
                width =  parent.offsetWidth;
                parent = parent.parentNode;
            }
            return width;
        };

        /**
         * Set the src and srcset attribute for a Dynamic Media Image which auto smart crops enabled.
         * @param {HTMLElement} component the image component
         * @param {{}} properties the component properties
         */
        var setDMAttributes = function(component, properties) {
            // for v3 we first have to turn the dpr on
            var src = properties.src.replace(SRC_URI_DPR_OFF, SRC_URI_DPR_ON);
            src = src.replace(SRC_URI_TEMPLATE_DPR_VAR, dpr);
            var smartCrops = {};
            var width;
            if (properties["smartcroprendition"] === "SmartCrop:Auto") {
                smartCrops = getAutoSmartCrops(src);
            }
            var hasWidths = (properties.widths && properties.widths.length > 0) || Object.keys(smartCrops).length > 0;
            if (hasWidths) {
                var image = component.querySelector("img");
                var elemWidth = getWidth(component, component.parentNode);
                if (properties["smartcroprendition"] === "SmartCrop:Auto") {
                    image.setAttribute("srcset", CMP.image.dynamicMedia.getSrcSet(src, smartCrops));
                    width = getOptimalWidth(Object.keys(smartCrops, elemWidth));
                    image.setAttribute("src", CMP.image.dynamicMedia.getSrc(src, smartCrops[width]));
                } else {
                    width = getOptimalWidth(properties.widths, elemWidth);
                    image.setAttribute("src", CMP.image.dynamicMedia.getSrc(src, width));
                }
            }
        };

        /**
         * Get the src attribute based on the optimal width
         * @param {String} src the src uri
         * @param {String} width the element width
         * @returns {String} the final src attribute
         */
        var getSrc = function(src, width) {
            if (src.indexOf(SRC_URI_TEMPLATE_WIDTH_VAR) > -1) {
                src = src.replace(SRC_URI_TEMPLATE_WIDTH_VAR, width);
            }
            return src;
        };


        return {
            getAutoSmartCrops: getAutoSmartCrops,
            getSrcSet: getSrcSet,
            getSrc: getSrc,
            setDMAttributes: setDMAttributes,
            getWidth: getWidth
        };
    }());
    document.dispatchEvent(new CustomEvent("core.wcm.components.commons.site.image.dynamic-media.loaded"));
}(window.document));

/*******************************************************************************
 * Copyright 2016 Adobe
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 ******************************************************************************/
(function() {
    "use strict";

    var NS = "cmp";
    var IS = "image";

    var EMPTY_PIXEL = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
    var LAZY_THRESHOLD_DEFAULT = 0;
    var SRC_URI_TEMPLATE_WIDTH_VAR = "{.width}";
    var SRC_URI_TEMPLATE_WIDTH_VAR_ASSET_DELIVERY = "width={width}";
    var SRC_URI_TEMPLATE_DPR_VAR = "{dpr}";

    var selectors = {
        self: "[data-" + NS + '-is="' + IS + '"]',
        image: '[data-cmp-hook-image="image"]',
        map: '[data-cmp-hook-image="map"]',
        area: '[data-cmp-hook-image="area"]'
    };

    var lazyLoader = {
        "cssClass": "cmp-image__image--is-loading",
        "style": {
            "height": 0,
            "padding-bottom": "" // will be replaced with % ratio
        }
    };

    var properties = {
        /**
         * An array of alternative image widths (in pixels).
         * Used to replace a {.width} variable in the src property with an optimal width if a URI template is provided.
         *
         * @memberof Image
         * @type {Number[]}
         * @default []
         */
        "widths": {
            "default": [],
            "transform": function(value) {
                var widths = [];
                value.split(",").forEach(function(item) {
                    item = parseFloat(item);
                    if (!isNaN(item)) {
                        widths.push(item);
                    }
                });
                return widths;
            }
        },
        /**
         * Indicates whether the image should be rendered lazily.
         *
         * @memberof Image
         * @type {Boolean}
         * @default false
         */
        "lazy": {
            "default": false,
            "transform": function(value) {
                return !(value === null || typeof value === "undefined");
            }
        },
        /**
         * Indicates image is DynamicMedia image.
         *
         * @memberof Image
         * @type {Boolean}
         * @default false
         */
        "dmimage": {
            "default": false,
            "transform": function(value) {
                return !(value === null || typeof value === "undefined");
            }
        },
        /**
         * The lazy threshold.
         * This is the number of pixels, in advance of becoming visible, when an lazy-loading image should begin
         * to load.
         *
         * @memberof Image
         * @type {Number}
         * @default 0
         */
        "lazythreshold": {
            "default": 0,
            "transform": function(value) {
                var val =  parseInt(value);
                if (isNaN(val)) {
                    return LAZY_THRESHOLD_DEFAULT;
                }
                return val;
            }
        },
        /**
         * The image source.
         *
         * Can be a simple image source, or a URI template representation that
         * can be variable expanded - useful for building an image configuration with an alternative width.
         * e.g. '/path/image.coreimg{.width}.jpeg/1506620954214.jpeg'
         *
         * @memberof Image
         * @type {String}
         */
        "src": {
            "transform": function(value) {
                return decodeURIComponent(value);
            }
        }
    };

    var devicePixelRatio = window.devicePixelRatio || 1;

    function Image(config) {
        var that = this;

        var smartCrops = {};

        var useAssetDelivery = false;
        var srcUriTemplateWidthVar = SRC_URI_TEMPLATE_WIDTH_VAR;

        function init(config) {
            // prevents multiple initialization
            config.element.removeAttribute("data-" + NS + "-is");

            // check if asset delivery is used
            if (config.options.src && config.options.src.indexOf(SRC_URI_TEMPLATE_WIDTH_VAR_ASSET_DELIVERY) >= 0) {
                useAssetDelivery = true;
                srcUriTemplateWidthVar = SRC_URI_TEMPLATE_WIDTH_VAR_ASSET_DELIVERY;
            }

            that._properties = CMP.utils.setupProperties(config.options, properties);
            cacheElements(config.element);
            // check image is DM asset; if true try to make req=set
            if (config.options.src && Object.prototype.hasOwnProperty.call(config.options, "dmimage") && (config.options["smartcroprendition"] === "SmartCrop:Auto")) {
                smartCrops = CMP.image.dynamicMedia.getAutoSmartCrops(config.options.src);
            }

            if (!that._elements.noscript) {
                return;
            }

            that._elements.container = that._elements.link ? that._elements.link : that._elements.self;

            unwrapNoScript();

            if (that._properties.lazy) {
                addLazyLoader();
            }

            if (that._elements.map) {
                that._elements.image.addEventListener("load", onLoad);
            }

            window.addEventListener("resize", onWindowResize);
            ["focus", "click", "load", "transitionend", "animationend", "scroll"].forEach(function(name) {
                document.addEventListener(name, that.update);
            });

            that._elements.image.addEventListener("cmp-image-redraw", that.update);

            that._interSectionObserver = new IntersectionObserver(function(entries, interSectionObserver) {
                entries.forEach(function(entry) {
                    if (entry.intersectionRatio > 0) {
                        that.update();
                    }
                });
            });
            that._interSectionObserver.observe(that._elements.self);

            that.update();
        }

        function loadImage() {
            var hasWidths = (that._properties.widths && that._properties.widths.length > 0) || Object.keys(smartCrops).length > 0;
            var replacement;
            if (Object.keys(smartCrops).length > 0) {
                var optimalWidth = getOptimalWidth(Object.keys(smartCrops), false);
                replacement = smartCrops[optimalWidth];
            } else {
                replacement = hasWidths ? (that._properties.dmimage ? "" : ".") + getOptimalWidth(that._properties.widths, true) : "";
            }
            if (useAssetDelivery) {
                replacement = replacement !== "" ? ("width=" + replacement.substring(1)) : "";
            }
            var url = that._properties.src.replace(srcUriTemplateWidthVar, replacement);
            url = url.replace(SRC_URI_TEMPLATE_DPR_VAR, devicePixelRatio);

            var imgSrcAttribute = that._elements.image.getAttribute("src");

            if (url !== imgSrcAttribute) {
                if (imgSrcAttribute === null || imgSrcAttribute === EMPTY_PIXEL) {
                    that._elements.image.setAttribute("src", url);
                } else {
                    var urlTemplateParts = that._properties.src.split(srcUriTemplateWidthVar);
                    // check if image src was dynamically swapped meanwhile (e.g. by Target)
                    var isImageRefSame = imgSrcAttribute.startsWith(urlTemplateParts[0]);
                    if (isImageRefSame && urlTemplateParts.length > 1) {
                        isImageRefSame = imgSrcAttribute.endsWith(urlTemplateParts[urlTemplateParts.length - 1]);
                    }
                    if (isImageRefSame) {
                        that._elements.image.setAttribute("src", url);
                        if (!hasWidths) {
                            window.removeEventListener("scroll", that.update);
                        }
                    }
                }
            }
            if (that._lazyLoaderShowing) {
                that._elements.image.addEventListener("load", removeLazyLoader);
            }
            that._interSectionObserver.unobserve(that._elements.self);
        }

        function getOptimalWidth(widths, useDevicePixelRatio) {
            var container = that._elements.self;
            var containerWidth = container.clientWidth;
            while (containerWidth === 0 && container.parentNode) {
                container = container.parentNode;
                containerWidth = container.clientWidth;
            }

            var dpr = useDevicePixelRatio ? devicePixelRatio : 1;
            var optimalWidth = containerWidth * dpr;
            var len = widths.length;
            var key = 0;

            while ((key < len - 1) && (widths[key] < optimalWidth)) {
                key++;
            }

            return widths[key].toString();
        }

        function addLazyLoader() {
            var width = that._elements.image.getAttribute("width");
            var height = that._elements.image.getAttribute("height");

            if (width && height) {
                var ratio = (height / width) * 100;
                var styles = lazyLoader.style;

                styles["padding-bottom"] = ratio + "%";

                for (var s in styles) {
                    if (Object.prototype.hasOwnProperty.call(styles, s)) {
                        that._elements.image.style[s] = styles[s];
                    }
                }
            }
            that._elements.image.setAttribute("src", EMPTY_PIXEL);
            that._elements.image.classList.add(lazyLoader.cssClass);
            that._lazyLoaderShowing = true;
        }

        function unwrapNoScript() {
            var markup = decodeNoscript(that._elements.noscript.textContent.trim());
            var parser = new DOMParser();

            // temporary document avoids requesting the image before removing its src
            var temporaryDocument = parser.parseFromString(markup, "text/html");
            var imageElement = temporaryDocument.querySelector(selectors.image);
            imageElement.removeAttribute("src");
            that._elements.container.insertBefore(imageElement, that._elements.noscript);

            var mapElement = temporaryDocument.querySelector(selectors.map);
            if (mapElement) {
                that._elements.container.insertBefore(mapElement, that._elements.noscript);
            }

            that._elements.noscript.parentNode.removeChild(that._elements.noscript);
            if (that._elements.container.matches(selectors.image)) {
                that._elements.image = that._elements.container;
            } else {
                that._elements.image = that._elements.container.querySelector(selectors.image);
            }

            that._elements.map = that._elements.container.querySelector(selectors.map);
            that._elements.areas = that._elements.container.querySelectorAll(selectors.area);
        }

        function removeLazyLoader() {
            that._elements.image.classList.remove(lazyLoader.cssClass);
            for (var property in lazyLoader.style) {
                if (Object.prototype.hasOwnProperty.call(lazyLoader.style, property)) {
                    that._elements.image.style[property] = "";
                }
            }
            that._elements.image.removeEventListener("load", removeLazyLoader);
            that._lazyLoaderShowing = false;
        }

        function isLazyVisible() {
            if (that._elements.container.offsetParent === null) {
                return false;
            }

            var wt = window.pageYOffset;
            var wb = wt + document.documentElement.clientHeight;
            var et = that._elements.container.getBoundingClientRect().top + wt;
            var eb = et + that._elements.container.clientHeight;

            return eb >= wt - that._properties.lazythreshold && et <= wb + that._properties.lazythreshold;
        }

        function resizeAreas() {
            if (that._elements.areas && that._elements.areas.length > 0) {
                for (var i = 0; i < that._elements.areas.length; i++) {
                    var width = that._elements.image.width;
                    var height = that._elements.image.height;

                    if (width && height) {
                        var relcoords = that._elements.areas[i].dataset.cmpRelcoords;
                        if (relcoords) {
                            var relativeCoordinates = relcoords.split(",");
                            var coordinates = new Array(relativeCoordinates.length);

                            for (var j = 0; j < coordinates.length; j++) {
                                if (j % 2 === 0) {
                                    coordinates[j] = parseInt(relativeCoordinates[j] * width);
                                } else {
                                    coordinates[j] = parseInt(relativeCoordinates[j] * height);
                                }
                            }

                            that._elements.areas[i].coords = coordinates;
                        }
                    }
                }
            }
        }

        function cacheElements(wrapper) {
            that._elements = {};
            that._elements.self = wrapper;
            var hooks = that._elements.self.querySelectorAll("[data-" + NS + "-hook-" + IS + "]");

            for (var i = 0; i < hooks.length; i++) {
                var hook = hooks[i];
                var capitalized = IS;
                capitalized = capitalized.charAt(0).toUpperCase() + capitalized.slice(1);
                var key = hook.dataset[NS + "Hook" + capitalized];
                that._elements[key] = hook;
            }
        }

        function onWindowResize() {
            that.update();
            resizeAreas();
        }

        function onLoad() {
            resizeAreas();
        }

        that.update = function() {
            if (that._properties.lazy) {
                if (isLazyVisible()) {
                    loadImage();
                }
            } else {
                loadImage();
            }
        };

        if (config && config.element) {
            init(config);
        }
    }

    function onDocumentReady() {
        var elements = document.querySelectorAll(selectors.self);
        for (var i = 0; i < elements.length; i++) {
            new Image({ element: elements[i], options: CMP.utils.readData(elements[i], IS) });
        }

        var MutationObserver = window.MutationObserver || window.WebKitMutationObserver || window.MozMutationObserver;
        var body             = document.querySelector("body");
        var observer         = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                // needed for IE
                var nodesArray = [].slice.call(mutation.addedNodes);
                if (nodesArray.length > 0) {
                    nodesArray.forEach(function(addedNode) {
                        if (addedNode.querySelectorAll) {
                            var elementsArray = [].slice.call(addedNode.querySelectorAll(selectors.self));
                            elementsArray.forEach(function(element) {
                                new Image({ element: element, options: CMP.utils.readData(element, IS) });
                            });
                        }
                    });
                }
            });
        });

        observer.observe(body, {
            subtree: true,
            childList: true,
            characterData: true
        });
    }

    var documentReady = document.readyState !== "loading" ? Promise.resolve() : new Promise(function(resolve) {
        document.addEventListener("DOMContentLoaded", resolve);
    });

    Promise.all([documentReady]).then(onDocumentReady);
    /*
        on drag & drop of the component into a parsys, noscript's content will be escaped multiple times by the editor which creates
        the DOM for editing; the HTML parser cannot be used here due to the multiple escaping
     */
    function decodeNoscript(text) {
        text = text.replace(/&(amp;)*lt;/g, "<");
        text = text.replace(/&(amp;)*gt;/g, ">");
        return text;
    }

})();

/*******************************************************************************
 * Copyright 2017 Adobe
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 ******************************************************************************/
(function() {
    "use strict";

    var NS = "cmp";
    var IS = "search";

    var DELAY = 300; // time before fetching new results when the user is typing a search string
    var LOADING_DISPLAY_DELAY = 300; // minimum time during which the loading indicator is displayed
    var PARAM_RESULTS_OFFSET = "resultsOffset";

    var keyCodes = {
        TAB: 9,
        ENTER: 13,
        ESCAPE: 27,
        ARROW_UP: 38,
        ARROW_DOWN: 40
    };

    var selectors = {
        self: "[data-" + NS + '-is="' + IS + '"]',
        item: {
            self: "[data-" + NS + "-hook-" + IS + '="item"]',
            title: "[data-" + NS + "-hook-" + IS + '="itemTitle"]',
            focused: "." + NS + "-search__item--is-focused"
        }
    };

    var properties = {
        /**
         * The minimum required length of the search term before results are fetched.
         *
         * @memberof Search
         * @type {Number}
         * @default 3
         */
        minLength: {
            "default": 3,
            transform: function(value) {
                value = parseFloat(value);
                return isNaN(value) ? null : value;
            }
        },
        /**
         * The maximal number of results fetched by a search request.
         *
         * @memberof Search
         * @type {Number}
         * @default 10
         */
        resultsSize: {
            "default": 10,
            transform: function(value) {
                value = parseFloat(value);
                return isNaN(value) ? null : value;
            }
        }
    };

    var idCount = 0;

    function readData(element) {
        var data = element.dataset;
        var options = [];
        var capitalized = IS;
        capitalized = capitalized.charAt(0).toUpperCase() + capitalized.slice(1);
        var reserved = ["is", "hook" + capitalized];

        for (var key in data) {
            if (Object.prototype.hasOwnProperty.call(data, key)) {
                var value = data[key];

                if (key.indexOf(NS) === 0) {
                    key = key.slice(NS.length);
                    key = key.charAt(0).toLowerCase() + key.substring(1);

                    if (reserved.indexOf(key) === -1) {
                        options[key] = value;
                    }
                }
            }
        }

        return options;
    }

    function toggleShow(element, show) {
        if (element) {
            if (show !== false) {
                element.style.display = "block";
                element.setAttribute("aria-hidden", false);
            } else {
                element.style.display = "none";
                element.setAttribute("aria-hidden", true);
            }
        }
    }

    function serialize(form) {
        var query = [];
        if (form && form.elements) {
            for (var i = 0; i < form.elements.length; i++) {
                var node = form.elements[i];
                if (!node.disabled && node.name) {
                    var param = [node.name, encodeURIComponent(node.value)];
                    query.push(param.join("="));
                }
            }
        }
        return query.join("&");
    }

    function mark(node, regex) {
        if (!node || !regex) {
            return;
        }

        // text nodes
        if (node.nodeType === 3) {
            var nodeValue = node.nodeValue;
            var match = regex.exec(nodeValue);

            if (nodeValue && match) {
                var element = document.createElement("mark");
                element.className = NS + "-search__item-mark";
                element.appendChild(document.createTextNode(match[0]));

                var after = node.splitText(match.index);
                after.nodeValue = after.nodeValue.substring(match[0].length);
                node.parentNode.insertBefore(element, after);
            }
        } else if (node.hasChildNodes()) {
            for (var i = 0; i < node.childNodes.length; i++) {
                // recurse
                mark(node.childNodes[i], regex);
            }
        }
    }

    function Search(config) {
        if (config.element) {
            // prevents multiple initialization
            config.element.removeAttribute("data-" + NS + "-is");
        }

        this._cacheElements(config.element);
        this._setupProperties(config.options);

        this._action = this._elements.form.getAttribute("action");
        this._resultsOffset = 0;
        this._hasMoreResults = true;

        this._elements.input.addEventListener("input", this._onInput.bind(this));
        this._elements.input.addEventListener("focus", this._onInput.bind(this));
        this._elements.input.addEventListener("keydown", this._onKeydown.bind(this));
        this._elements.clear.addEventListener("click", this._onClearClick.bind(this));
        document.addEventListener("click", this._onDocumentClick.bind(this));
        this._elements.results.addEventListener("scroll", this._onScroll.bind(this));

        this._makeAccessible();
    }

    Search.prototype._displayResults = function() {
        if (this._elements.input.value.length === 0) {
            toggleShow(this._elements.clear, false);
            this._cancelResults();
        } else if (this._elements.input.value.length < this._properties.minLength) {
            toggleShow(this._elements.clear, true);
        } else {
            this._updateResults();
            toggleShow(this._elements.clear, true);
        }
    };

    Search.prototype._onScroll = function(event) {
        // fetch new results when the results to be scrolled down are less than the visible results
        if (this._elements.results.scrollTop + 2 * this._elements.results.clientHeight >= this._elements.results.scrollHeight) {
            this._resultsOffset += this._properties.resultsSize;
            this._displayResults();
        }
    };

    Search.prototype._onInput = function(event) {
        var self = this;
        self._cancelResults();
        // start searching when the search term reaches the minimum length
        this._timeout = setTimeout(function() {
            self._displayResults();
        }, DELAY);
    };

    Search.prototype._onKeydown = function(event) {
        var self = this;

        switch (event.keyCode) {
            case keyCodes.TAB:
                if (self._resultsOpen()) {
                    toggleShow(self._elements.results, false);
                    self._elements.input.setAttribute("aria-expanded", "false");
                }
                break;
            case keyCodes.ENTER:
                event.preventDefault();
                if (self._resultsOpen()) {
                    var focused = self._elements.results.querySelector(selectors.item.focused);
                    if (focused) {
                        focused.click();
                    }
                }
                break;
            case keyCodes.ESCAPE:
                self._cancelResults();
                break;
            case keyCodes.ARROW_UP:
                if (self._resultsOpen()) {
                    event.preventDefault();
                    self._stepResultFocus(true);
                }
                break;
            case keyCodes.ARROW_DOWN:
                if (self._resultsOpen()) {
                    event.preventDefault();
                    self._stepResultFocus();
                } else {
                    // test the input and if necessary fetch and display the results
                    self._onInput();
                }
                break;
            default:
                return;
        }
    };

    Search.prototype._onClearClick = function(event) {
        event.preventDefault();
        this._elements.input.value = "";
        toggleShow(this._elements.clear, false);
        toggleShow(this._elements.results, false);
        this._elements.input.setAttribute("aria-expanded", "false");
    };

    Search.prototype._onDocumentClick = function(event) {
        var inputContainsTarget =  this._elements.input.contains(event.target);
        var resultsContainTarget = this._elements.results.contains(event.target);

        if (!(inputContainsTarget || resultsContainTarget)) {
            toggleShow(this._elements.results, false);
            this._elements.input.setAttribute("aria-expanded", "false");
        }
    };

    Search.prototype._resultsOpen = function() {
        return this._elements.results.style.display !== "none";
    };

    Search.prototype._makeAccessible = function() {
        var id = NS + "-search-results-" + idCount;
        this._elements.input.setAttribute("aria-owns", id);
        this._elements.results.id = id;
        idCount++;
    };

    Search.prototype._generateItems = function(data, results) {
        var self = this;

        data.forEach(function(item) {
            var el = document.createElement("span");
            el.innerHTML = self._elements.itemTemplate.innerHTML;
            el.querySelectorAll(selectors.item.title)[0].appendChild(document.createTextNode(item.title));
            el.querySelectorAll(selectors.item.self)[0].setAttribute("href", self._safeHref(item.url));
            results.innerHTML += el.innerHTML;
        });
    };

    Search.prototype._safeHref = function(href) {
        var a = document.createElement("a");
        a.href = href;
        return a.pathname;
    };

    Search.prototype._markResults = function() {
        var nodeList = this._elements.results.querySelectorAll(selectors.item.self);
        var escapedTerm = this._elements.input.value.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
        var regex = new RegExp("(" + escapedTerm + ")", "gi");

        for (var i = this._resultsOffset - 1; i < nodeList.length; ++i) {
            var result = nodeList[i];
            mark(result, regex);
        }
    };

    Search.prototype._stepResultFocus = function(reverse) {
        var results = this._elements.results.querySelectorAll(selectors.item.self);
        var focused = this._elements.results.querySelector(selectors.item.focused);
        var newFocused;
        var index = Array.prototype.indexOf.call(results, focused);
        var focusedCssClass = NS + "-search__item--is-focused";

        if (results.length > 0) {

            if (!reverse) {
                // highlight the next result
                if (index < 0) {
                    results[0].classList.add(focusedCssClass);
                    results[0].setAttribute("aria-selected", "true");
                } else if (index + 1 < results.length) {
                    results[index].classList.remove(focusedCssClass);
                    results[index].setAttribute("aria-selected", "false");
                    results[index + 1].classList.add(focusedCssClass);
                    results[index + 1].setAttribute("aria-selected", "true");
                }

                // if the last visible result is partially hidden, scroll up until it's completely visible
                newFocused = this._elements.results.querySelector(selectors.item.focused);
                if (newFocused) {
                    var bottomHiddenHeight = newFocused.offsetTop + newFocused.offsetHeight - this._elements.results.scrollTop - this._elements.results.clientHeight;
                    if (bottomHiddenHeight > 0) {
                        this._elements.results.scrollTop += bottomHiddenHeight;
                    } else {
                        this._onScroll();
                    }
                }

            } else {
                // highlight the previous result
                if (index >= 1) {
                    results[index].classList.remove(focusedCssClass);
                    results[index].setAttribute("aria-selected", "false");
                    results[index - 1].classList.add(focusedCssClass);
                    results[index - 1].setAttribute("aria-selected", "true");
                }

                // if the first visible result is partially hidden, scroll down until it's completely visible
                newFocused = this._elements.results.querySelector(selectors.item.focused);
                if (newFocused) {
                    var topHiddenHeight = this._elements.results.scrollTop - newFocused.offsetTop;
                    if (topHiddenHeight > 0) {
                        this._elements.results.scrollTop -= topHiddenHeight;
                    }
                }
            }
        }
    };

    Search.prototype._updateResults = function() {
        var self = this;
        if (self._hasMoreResults) {
            var request = new XMLHttpRequest();
            var url = self._action + "?" + serialize(self._elements.form) + "&" + PARAM_RESULTS_OFFSET + "=" + self._resultsOffset;

            request.open("GET", url, true);
            request.onload = function() {
                // when the results are loaded: hide the loading indicator and display the search icon after a minimum period
                setTimeout(function() {
                    toggleShow(self._elements.loadingIndicator, false);
                    toggleShow(self._elements.icon, true);
                }, LOADING_DISPLAY_DELAY);
                if (request.status >= 200 && request.status < 400) {
                    // success status
                    var data = JSON.parse(request.responseText);
                    if (data.length > 0) {
                        self._generateItems(data, self._elements.results);
                        self._markResults();
                        toggleShow(self._elements.results, true);
                        self._elements.input.setAttribute("aria-expanded", "true");
                    } else {
                        self._hasMoreResults = false;
                    }
                    // the total number of results is not a multiple of the fetched results:
                    // -> we reached the end of the query
                    if (self._elements.results.querySelectorAll(selectors.item.self).length % self._properties.resultsSize > 0) {
                        self._hasMoreResults = false;
                    }
                } else {
                    // error status
                }
            };
            // when the results are loading: display the loading indicator and hide the search icon
            toggleShow(self._elements.loadingIndicator, true);
            toggleShow(self._elements.icon, false);
            request.send();
        }
    };

    Search.prototype._cancelResults = function() {
        clearTimeout(this._timeout);
        this._elements.results.scrollTop = 0;
        this._resultsOffset = 0;
        this._hasMoreResults = true;
        this._elements.results.innerHTML = "";
        this._elements.input.setAttribute("aria-expanded", "false");
    };

    Search.prototype._cacheElements = function(wrapper) {
        this._elements = {};
        this._elements.self = wrapper;
        var hooks = this._elements.self.querySelectorAll("[data-" + NS + "-hook-" + IS + "]");

        for (var i = 0; i < hooks.length; i++) {
            var hook = hooks[i];
            var capitalized = IS;
            capitalized = capitalized.charAt(0).toUpperCase() + capitalized.slice(1);
            var key = hook.dataset[NS + "Hook" + capitalized];
            this._elements[key] = hook;
        }
    };

    Search.prototype._setupProperties = function(options) {
        this._properties = {};

        for (var key in properties) {
            if (Object.prototype.hasOwnProperty.call(properties, key)) {
                var property = properties[key];
                if (options && options[key] != null) {
                    if (property && typeof property.transform === "function") {
                        this._properties[key] = property.transform(options[key]);
                    } else {
                        this._properties[key] = options[key];
                    }
                } else {
                    this._properties[key] = properties[key]["default"];
                }
            }
        }
    };

    function onDocumentReady() {
        var elements = document.querySelectorAll(selectors.self);
        for (var i = 0; i < elements.length; i++) {
            new Search({ element: elements[i], options: readData(elements[i]) });
        }

        var MutationObserver = window.MutationObserver || window.WebKitMutationObserver || window.MozMutationObserver;
        var body = document.querySelector("body");
        var observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                // needed for IE
                var nodesArray = [].slice.call(mutation.addedNodes);
                if (nodesArray.length > 0) {
                    nodesArray.forEach(function(addedNode) {
                        if (addedNode.querySelectorAll) {
                            var elementsArray = [].slice.call(addedNode.querySelectorAll(selectors.self));
                            elementsArray.forEach(function(element) {
                                new Search({ element: element, options: readData(element) });
                            });
                        }
                    });
                }
            });
        });

        observer.observe(body, {
            subtree: true,
            childList: true,
            characterData: true
        });
    }

    if (document.readyState !== "loading") {
        onDocumentReady();
    } else {
        document.addEventListener("DOMContentLoaded", onDocumentReady);
    }

})();

/*******************************************************************************
 * Copyright 2016 Adobe
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 ******************************************************************************/
(function() {
    "use strict";

    var NS = "cmp";
    var IS = "formText";
    var IS_DASH = "form-text";
    var SELF_SELECTOR = "[data-" + NS + '-is="' + IS + '"]';

    var selectors = {
        self: SELF_SELECTOR,
        validationMessage: SELF_SELECTOR + " .cmp-form-text__validation-message"
    };

    var displayValidationMessage = false;

    var properties = {
        /**
         * A validation message to display if there is a type mismatch between the user input and expected input.
         *
         * @type {String}
         */
        constraintMessage: "",
        /**
         * A validation message to display if no input is supplied, but input is expected for the field.
         *
         * @type {String}
         */
        requiredMessage: ""
    };

    function readData(element) {
        var data = element.dataset;
        var options = [];
        var capitalized = IS;
        capitalized = capitalized.charAt(0).toUpperCase() + capitalized.slice(1);
        var reserved = ["is", "hook" + capitalized];

        for (var key in data) {
            if (Object.prototype.hasOwnProperty.call(data, key)) {
                var value = data[key];

                if (key.indexOf(NS) === 0) {
                    key = key.slice(NS.length);
                    key = key.charAt(0).toLowerCase() + key.substring(1);

                    if (reserved.indexOf(key) === -1) {
                        options[key] = value;
                    }
                }
            }
        }

        return options;
    }

    function FormText(config) {
        if (config.element) {
            // prevents multiple initialization
            config.element.removeAttribute("data-" + NS + "-is");
        }

        this._cacheElements(config.element);
        this._setupProperties(config.options);

        this._elements.input.addEventListener("invalid", this._onInvalid.bind(this));
        this._elements.input.addEventListener("input", this._onInput.bind(this));
        if (displayValidationMessage) {
            this._elements.input.checkValidity();
        }
    }

    FormText.prototype._onInvalid = function(event) {
        event.target.setCustomValidity("");
        if (event.target.validity.typeMismatch) {
            if (this._properties.constraintMessage) {
                event.target.setCustomValidity(this._properties.constraintMessage);
            }
        } else if (event.target.validity.valueMissing) {
            if (this._properties.requiredMessage) {
                event.target.setCustomValidity(this._properties.requiredMessage);
            }
        }
        if (displayValidationMessage) {
            var validationMessage = event.target.parentElement.querySelector(".cmp-form-text__validation-message");
            if (validationMessage) {
                validationMessage.innerText = event.target.validationMessage;
            }
        }
    };

    FormText.prototype._onInput = function(event) {
        event.target.setCustomValidity("");
        if (displayValidationMessage) {
            event.target.checkValidity();
        }
    };

    FormText.prototype._cacheElements = function(wrapper) {
        this._elements = {};
        this._elements.self = wrapper;
        var hooks = this._elements.self.querySelectorAll("[data-" + NS + "-hook-" + IS_DASH + "]");
        for (var i = 0; i < hooks.length; i++) {
            var hook = hooks[i];
            var capitalized = IS;
            capitalized = capitalized.charAt(0).toUpperCase() + capitalized.slice(1);
            var key = hook.dataset[NS + "Hook" + capitalized];
            this._elements[key] = hook;
        }
    };

    FormText.prototype._setupProperties = function(options) {
        this._properties = {};

        for (var key in properties) {
            if (Object.prototype.hasOwnProperty.call(properties, key)) {
                var property = properties[key];
                if (options && options[key] != null) {
                    if (property && typeof property.transform === "function") {
                        this._properties[key] = property.transform(options[key]);
                    } else {
                        this._properties[key] = options[key];
                    }
                } else {
                    this._properties[key] = properties[key]["default"];
                }
            }
        }
    };

    function onDocumentReady() {
        var validationMessages = document.querySelectorAll(selectors.validationMessage);
        if (validationMessages && validationMessages.length > 0) {
            displayValidationMessage = true;
        }

        var elements = document.querySelectorAll(selectors.self);
        for (var i = 0; i < elements.length; i++) {
            new FormText({ element: elements[i], options: readData(elements[i]) });
        }

        var MutationObserver = window.MutationObserver || window.WebKitMutationObserver || window.MozMutationObserver;
        var body = document.querySelector("body");
        var observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                // needed for IE
                var nodesArray = [].slice.call(mutation.addedNodes);
                if (nodesArray.length > 0) {
                    nodesArray.forEach(function(addedNode) {
                        if (addedNode.querySelectorAll) {
                            var elementsArray = [].slice.call(addedNode.querySelectorAll(selectors.self));
                            elementsArray.forEach(function(element) {
                                new FormText({ element: element, options: readData(element) });
                            });
                        }
                    });
                }
            });
        });

        observer.observe(body, {
            subtree: true,
            childList: true,
            characterData: true
        });
    }

    if (document.readyState !== "loading") {
        onDocumentReady();
    } else {
        document.addEventListener("DOMContentLoaded", onDocumentReady);
    }

})();

/*******************************************************************************
 * Copyright 2020 Adobe
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 ******************************************************************************/
(function() {
    "use strict";

    var NS = "cmp";
    var IS = "pdfviewer";
    var SDK_URL = "https://acrobatservices.adobe.com/view-sdk/viewer.js";
    var SDK_READY_EVENT = "adobe_dc_view_sdk.ready";

    var selectors = {
        self: "[data-" + NS + '-is="' + IS + '"]',
        sdkScript: 'script[src="' + SDK_URL + '"]'
    };

    function initSDK() {
        var sdkIncluded = document.querySelectorAll(selectors.sdkScript).length > 0;
        if (!window.adobe_dc_view_sdk && !sdkIncluded) {
            var dcv = document.createElement("script");
            dcv.type = "text/javascript";
            dcv.src = SDK_URL;
            document.body.appendChild(dcv);
        }
    }

    function previewPdf(component) {
        // prevents multiple initialization
        component.removeAttribute("data-" + NS + "-is");

        // add the view sdk to the page
        initSDK();

        // manage the preview
        if (component.dataset && component.id) {
            if (window.AdobeDC && window.AdobeDC.View) {
                dcView(component);
            } else {
                document.addEventListener(SDK_READY_EVENT, function() {
                    dcView(component);
                });
            }
        }
    }

    function dcView(component) {
        var adobeDCView = new window.AdobeDC.View({
            clientId: component.dataset.cmpClientId,
            divId: component.id + "-content",
            reportSuiteId: component.dataset.cmpReportSuiteId
        });
        adobeDCView.previewFile({
            content: { location: { url: component.dataset.cmpDocumentPath } },
            metaData: { fileName: component.dataset.cmpDocumentFileName }
        }, JSON.parse(component.dataset.cmpViewerConfigJson));
    }

    /**
     * Document ready handler and DOM mutation observers. Initializes Accordion components as necessary.
     *
     * @private
     */
    function onDocumentReady() {
        var elements = document.querySelectorAll(selectors.self);
        for (var i = 0; i < elements.length; i++) {
            previewPdf(elements[i]);
        }

        var MutationObserver = window.MutationObserver || window.WebKitMutationObserver || window.MozMutationObserver;
        var body = document.querySelector("body");
        var observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                // needed for IE
                var nodesArray = [].slice.call(mutation.addedNodes);
                if (nodesArray.length > 0) {
                    nodesArray.forEach(function(addedNode) {
                        if (addedNode.querySelectorAll) {
                            var elementsArray = [].slice.call(addedNode.querySelectorAll(selectors.self));
                            elementsArray.forEach(function(element) {
                                previewPdf(element);
                            });
                        }
                    });
                }
            });
        });

        observer.observe(body, {
            subtree: true,
            childList: true,
            characterData: true
        });

    }

    if (document.readyState !== "loading") {
        onDocumentReady();
    } else {
        document.addEventListener("DOMContentLoaded", onDocumentReady);
    }
}());

!function(){"use strict";var e,t;function addClickedLinkToDataLayer(e){var a,n=(a=e.currentTarget)?a?.dataset?.cmpDataLayer?Object.keys(JSON.parse(a.dataset.cmpDataLayer))[0]:a?.id:null;"A"===e.target.tagName&&t.push({event:"cmp:click",eventInfo:{path:"component."+n,link:e.target.getAttribute("href")}})}function onDocumentReady(){let a=document.querySelectorAll(".richtext");for(let e=0;e<a.length;e++)a[e].parentNode.classList.contains("custom-bullet")&&a[e].querySelectorAll("ul").forEach((e=>{let t=e.children;for(let e=0;e<t.length;e++){t[e].classList.add("icon","icon-c-check","d-flex");let a=t[e].innerHTML;t[e].innerHTML="",$('<div class="richtext-align">'+a+"</div>").appendTo(t[e])}}));$(".richtext-component b").css("font-weight","600"),e=document.body.hasAttribute("data-cmp-data-layer-enabled"),t=e?window.adobeDataLayer=window.adobeDataLayer||[]:void 0,e&&function(){for(var e=document.getElementsByClassName("cmp-text"),t=0;t<e.length;t++)e[t].addEventListener("click",addClickedLinkToDataLayer)}()}"loading"!==document.readyState?onDocumentReady():document.addEventListener("DOMContentLoaded",onDocumentReady)}();
/**
 * WeChat Share Modal - JavaScript functionality
 * Provides functions to open/close modal and lazily generate QR codes.
 */

(function($) {
    'use strict';

    const QR_RUNTIME_URL = '/etc.clientlibs/ifx/components/common/wechatmodal/clientlib.min.js';
    const QR_RUNTIME_SELECTOR = 'script[data-ifx-wechat-qr-runtime]';

    let qrCodeInstance = null;
    let qrRuntimePromise = null;
    let lastFocusedElement = null;
    let openRequestId = 0;

    function getModalElements() {
        return {
            modal: document.getElementById('wechat-share-modal'),
            qrContainer: document.getElementById('wechat-qrcode'),
            qrWrapper: document.querySelector('.qr-code-container'),
            closeButton: document.querySelector('.wechat-modal-close')
        };
    }

    function getQRCodeStylingConstructor() {
        return window.QRCodeStyling || window.QRCodeStyling?.default;
    }

    function loadQRCodeRuntime() {
        if (getQRCodeStylingConstructor()) {
            return Promise.resolve();
        }

        if (qrRuntimePromise) {
            return qrRuntimePromise;
        }

        qrRuntimePromise = new Promise(function(resolve, reject) {
            let script = document.querySelector(QR_RUNTIME_SELECTOR);

            function handleLoad() {
                if (getQRCodeStylingConstructor()) {
                    resolve();
                    return;
                }

                script?.remove();
                reject(new Error('QR Code Styling library did not initialize.'));
            }

            function handleError() {
                script?.remove();
                reject(new Error('Unable to load the QR Code Styling library.'));
            }

            if (!script) {
                script = document.createElement('script');
                script.src = QR_RUNTIME_URL;
                script.async = true;
                script.setAttribute('data-ifx-wechat-qr-runtime', '');
            }

            script.addEventListener('load', handleLoad, { once: true });
            script.addEventListener('error', handleError, { once: true });

            if (!script.isConnected) {
                document.head.appendChild(script);
            }
        }).catch(function(error) {
            qrRuntimePromise = null;
            throw error;
        });

        return qrRuntimePromise;
    }

    function normalizeModalConfig(input) {
        if (typeof input === 'string') {
            return { url: input };
        }

        return { url: input?.url || window.location.href };
    }

    function setQrState(state) {
        const { qrWrapper } = getModalElements();

        if (!qrWrapper) {
            return;
        }

        qrWrapper.classList.remove('is-loading', 'has-error', 'is-ready');
        qrWrapper.classList.add(state);
    }

    function renderStatusMessage(message) {
        const { qrContainer } = getModalElements();

        if (qrContainer) {
            qrContainer.textContent = '';
            const statusMessage = document.createElement('p');
            statusMessage.className = 'wechat-modal-message';
            statusMessage.textContent = message;
            qrContainer.appendChild(statusMessage);
        }
    }

    function showModal() {
        const { modal, closeButton } = getModalElements();

        if (!modal) {
            return;
        }

        modal.removeAttribute('inert');
        modal.classList.add('show');
        modal.setAttribute('aria-hidden', 'false');
        lastFocusedElement = document.activeElement;
        closeButton?.focus();
    }

    function clearQrCode() {
        const { qrContainer } = getModalElements();

        if (qrContainer) {
            qrContainer.textContent = '';
        }

        qrCodeInstance = null;
    }

    function isCurrentOpenRequest(requestId) {
        return requestId === openRequestId;
    }

    /**
     * Opens the WeChat share modal with QR code for the given URL.
     * @param {string|Object} input - Share URL string or config object
     */
    window.openWeChatModal = function(input) {
        const config = normalizeModalConfig(input);
        const { modal } = getModalElements();

        if (!modal) {
            return;
        }

        const requestId = ++openRequestId;

        loadQRCodeRuntime()
            .then(function() {
                if (isCurrentOpenRequest(requestId)) {
                    clearQrCode();
                    showModal();
                    generateQRCode(config.url);
                }
            })
            .catch(function(error) {
                console.error('WeChat Modal Error:', error);
            });
    };

    /**
     * Closes the WeChat share modal.
     */
    window.closeWeChatModal = function() {
        const { modal } = getModalElements();

        if (modal) {
            ++openRequestId;
            const activeElement = document.activeElement;

            if (activeElement && modal.contains(activeElement) && typeof activeElement.blur === 'function') {
                activeElement.blur();
            }

            if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
                lastFocusedElement.focus();
            }

            modal.classList.remove('show');
            modal.setAttribute('inert', '');
            modal.setAttribute('aria-hidden', 'true');
            clearQrCode();
            setQrState('is-loading');
        }
    };

    /**
     * Generates a QR code for the provided URL.
     * @param {string} url - URL to encode
     */
    function generateQRCode(url) {
        const { qrContainer } = getModalElements();
        const QRCodeStyling = getQRCodeStylingConstructor();

        if (!qrContainer || !QRCodeStyling) {
            setQrState('has-error');
            renderStatusMessage('Unable to load the QR code generator.');
            return;
        }

        qrContainer.textContent = '';

        try {
            qrCodeInstance = new QRCodeStyling({
                width: 160,
                height: 160,
                type: 'svg',
                data: url,
                margin: 0,
                qrOptions: {
                    errorCorrectionLevel: 'Q'
                },
                dotsOptions: {
                    color: '#000000',
                    type: 'square',
                    roundSize: false
                },
                cornersSquareOptions: {
                    color: '#000000',
                    type: 'square',
                    roundSize: false
                },
                cornersDotOptions: {
                    color: '#000000',
                    type: 'square',
                    roundSize: false
                },
                backgroundOptions: {
                    color: '#ffffff'
                }
            });

            qrCodeInstance.append(qrContainer);
            setQrState('is-ready');
        } catch (error) {
            console.error('QR Code Generation Error:', error);
            setQrState('has-error');
            renderStatusMessage('Error generating QR code.');
        }
    }

    $(document).ready(function() {
        $('#wechat-share-modal .wechat-modal-close').on('click', function() {
            window.closeWeChatModal();
        });

        $('#wechat-share-modal').on('click', function(e) {
            if (e.target.id === 'wechat-share-modal') {
                window.closeWeChatModal();
            }
        });

        $(document).on('keydown', function(e) {
            if (e.key === 'Escape' || e.keyCode === 27) {
                const modal = document.getElementById('wechat-share-modal');

                if (modal && modal.classList.contains('show')) {
                    window.closeWeChatModal();
                }
            }
        });
    });

})(jQuery);

let _fnS7ModalViewer=null,_fnCleanupCallbacks=[],_fnPageScrollState=null;function getFunctionalInsightVideoUrls(e){const t=e||"";return window.location.hostname.includes("infineon.cn")?t.includes("scene7")?{serverUrl:"https://infineon.scene7.com/is/image/",videoServerUrl:"https://infineon.scene7.com/is/content/"}:{serverUrl:"https://assets.infineon.cn/is/image/",videoServerUrl:"https://assets.infineon.cn/is/content/"}:t.includes("scene7")?{serverUrl:"https://infineon.scene7.com/is/image/",videoServerUrl:"https://infineon.scene7.com/is/content/"}:{serverUrl:"https://assets.infineon.com/is/image/",videoServerUrl:"https://assets.infineon.com/is/content/"}}function isWeChatBrowser(){return/MicroMessenger/i.test(navigator.userAgent||"")}function isFunctionalInsightVideoGated(e){return"true"===e?.getAttribute("data-isgated")?.toLowerCase()||"true"===e?.getAttribute("data-isrestricted")?.toLowerCase()}function lockScene7CaptionWrapper(e){const t=document.getElementById(e);if(!t)return()=>{};const n=window.matchMedia("(min-width: 62rem)");let o=null,i=null;const applyWrapperPosition=()=>{if(!n.matches)return;const e=t.querySelector(".s7caption")?.parentElement;e&&(e.style.setProperty("top","88.5%","important"),e.style.setProperty("bottom","1%","important"))};return o=new MutationObserver(applyWrapperPosition),o.observe(t,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["style","class"]}),i=()=>applyWrapperPosition(),n.addEventListener("change",i),applyWrapperPosition(),()=>{o&&o.disconnect(),i&&n.removeEventListener("change",i)}}function addWeixinJSBridgeHandler(e){const t=document.getElementById(e);if(!t)return()=>{};const applyToVideo=e=>{if(e){try{e.playsInline=!0,e.setAttribute("playsinline","true"),e.setAttribute("webkit-playsinline","true");const n=t.dataset.x5VideoPlayerType||t.getAttribute("data-x5-video-player-type");n&&e.setAttribute("x5-video-player-type",n);const o=t.dataset.xWebkitAirplay||t.getAttribute("data-x-webkit-airplay");if(o&&e.setAttribute("x-webkit-airplay",o),isWeChatBrowser()&&(e.autoplay=!1,e.removeAttribute("autoplay"),e.preload="auto",e.pause(),!e.__ifxWeChatHandled)){e.__ifxWeChatHandled=!0;const playHandler=function(){e.play().catch((()=>{}))};e.addEventListener("click",playHandler),e.addEventListener("touchend",playHandler)}}catch(e){}isWeChatBrowser()&&setTimeout((()=>{const e=t.querySelector(".s7iconeffect");e&&(e.style.opacity="1",e.style.pointerEvents="auto",e.setAttribute("state","play"));const n=t.querySelector(".s7playpausebutton");n&&(n.setAttribute("selected","true"),n.setAttribute("aria-label","Play"),n.setAttribute("state","up"))}),300)}},n=t.querySelector("video");if(n)return applyToVideo(n),()=>{};let o=null;return o=new MutationObserver(((e,n)=>{const o=t.querySelector("video");o&&(applyToVideo(o),n.disconnect())})),o.observe(t,{childList:!0,subtree:!0}),()=>{o&&o.disconnect()}}function setEqualCardBodyHeight(e){let t,n=0;t=$(window).width()>991?$(e).find(".swiper-slide-active").length>0?$(e).find(".swiper-slide:not(.swiper-slide-active) .card-body"):$(e).find(".swiper-slide:not(:first-child) .card-body"):$(e).find(".swiper-slide .card-body"),t.css("height","auto"),t.each((function(){const e=$(this).outerHeight();n=Math.max(n,e)}));const o=Math.min(n,250);t.css({height:o+"px","max-height":"250px"})}function hideCardText(){$(window).width()>991&&$.each($(".swiper-slide"),(function(e,t){$(this).hasClass("swiper-slide-active")?($(this).find(".text").css("display","block"),$(this).find(".card-title").css("font-size","20px")):$(this).find(".text").css("display","none")}))}function getActiveIndex(e){const t=$(e).find(".swiper-slide").toArray(),n=$(e).find(".swiper-slide.swiper-slide-active")[0];return t.indexOf(n)}function handleSlideTranslate3D(e){let t=getActiveIndex(e.el);-1===t&&(t=0);let n=$(e?.el).find(".functional-insight-video-carousel");$(window).width()>767&&$(window).width()<992||$(window).width()<=767?$(n).css("transform",`translate3d(${-($(".swiper-slide").width()+16)*t}px, 0px, 0px)`):$(n).css("transform",`translate3d(${-353*t}px, 0px, 0px)`)}function loadswiperFninsight(){const e={320:{slidesPerView:"auto",spaceBetween:16},768:{slidesPerView:2.2,spaceBetween:16},992:{slidesPerView:1,spaceBetween:24},1200:{slidesPerView:1,spaceBetween:24},1400:{slidesPerView:1,spaceBetween:24},1920:{slidesPerView:1,spaceBetween:24}};$(".functional-insight-video-carousel-component").each((function(t,n){const o=$(n).find(".data-attributes").data("uniqueid"),i=`functional-insight-video-carousel-${o||t}`;let a=n.id||i,s=1;for(;document.getElementById(a)&&document.getElementById(a)!==n;)a=`${i}-${s++}`;if(n.id=a,!o)return;const r=n.querySelector(`.fnInsight-${o}`);if(!r)return;if(r.swiper&&!r.swiper.destroyed)return void r.swiper.update();const l=`functional-insight-swiper-${a.replace(/[^a-zA-Z0-9_-]/g,"-")}`;n.classList.add(l),loadCustomSwiper(l,"fnInsight",e,"functionalInsight")}))}function handleBadgeContent(){$(".badge-parent").each((function(e,t){let n=$(this).attr("data-articlebadge");if(null!=n&&(n=n.split(",")),n&&n.length>0){$($(t).find(".badge-container")[0]).empty();let e=$($(t).find(".badge-container")[0]).width();e-=71;let o=0,i=!0;$(n).each((function(a,s){let r,l=document.createElement("button");if(l.setAttribute("class","badge-btn body-04"),l.innerHTML=s,e>70&&i?$(t).find(".badge-container")[0].appendChild(l):o++,r=$(l).width()+8,e>=r?e-=r:(l.setAttribute("class","badge-btn body-04 add-ellipsis"),$(l).css("width",`${r}px`),i=!1),a===n.length-1&&0!=o){let e=document.createElement("div");e.setAttribute("class","more-details");let n=document.createElement("div");n.setAttribute("class","plus-icon icon icon-plus");let i=document.createElement("div");i.setAttribute("class","button-more"),i.innerText=`${o} more`,e.appendChild(n),e.appendChild(i),$(t).find(".badge-container")[0].appendChild(e)}}))}}))}function getVideoShareUrl(){const e=$(".model-pop"),t=e.attr("data-videoId");if(!t)return null;const n=new URL(window.location.href);n.searchParams.has("video")||n.searchParams.set("video",t);const o=e.closest(".articlecarousel-container").find(".section-title.dynamicAnchors").attr("data-anchorId");return o&&(n.hash=o),n.toString()}function openSharedVideo(e){const t=$('.fnVideoCard[data-videoId="'+e+'"]');if(!t.length)return;const n=window.location.hash.substring(1),o=n?document.getElementById(n):null;o?.scrollIntoView({behavior:"auto",block:"start",inline:"nearest"}),playVideo(t[0])}$(document).ready((function(){if($(document).on("click",(function(e){$(e.target.offsetParent).hasClass("card")||$(e.target).closest(".model-content").length||$(e.target).closest(".video-container").length||closePopup()})),window.location.search.includes("adobe_authoring")){let e=0,t=setInterval((()=>{loadswiperFninsight(),e++,e>3&&(clearInterval(t),t=null)}),2500);setTimeout((()=>{t&&(clearInterval(t),t=null)}),8500)}function initFuncInVideos(){let e=Boolean(getCookie("IS_LOGGED_IN")),t=Boolean(window?.userObject);$(".fn-insight-videos").each((function(n){let o=$(this).find(".videos").first(),i=$(this).find(".exclusive-video");if(!o.length)return;let a=$(this).next().find(".card-body .card-title"),s=`fn_insight_video_${n}`,r=isFunctionalInsightVideoGated(o[0]);a.find(".icon-lock-f, .icon-unlocked").remove();let l=$("<span>",{class:"icon"});!r||e&&t?(r&&a.prepend(l.addClass("icon-unlocked")),o.addClass(s),i.remove()):(a.prepend(l.addClass("icon-lock-f")),i.attr("id",s),$(this).children(":not(.exclusive-video)").remove())}));let n="."+new URLSearchParams(window.location.search).get("playVideoId");if(n){let e=$(n);e[0]?.scrollIntoView({behavior:"smooth",block:"center",inline:"nearest"}),e?.siblings(".play-button")[0]?.click()}}function closePopup(e){const t=e?$(e).closest(".model-pop")[0]:document.querySelector(".model-pop[open]"),n=new URLSearchParams(window.location.search).has("video"),o=n?document.getElementById(window.location.hash.substring(1)):null;for(t&&(t.close(),$(".video-share-menu").removeClass("active"),n&&function(){const e=new URL(window.location.href);e.searchParams.delete("video"),e.hash="",history.replaceState(null,"",e.pathname+e.search)}());_fnCleanupCallbacks.length>0;){const e=_fnCleanupCallbacks.pop();try{e()}catch(e){}}if(_fnS7ModalViewer){try{_fnS7ModalViewer.dispose()}catch(e){}_fnS7ModalViewer=null}const i=t?t.querySelector(".s7-modal-viewer"):null;i&&(i.innerHTML="",i.classList.remove("s7videoplayer"),i.classList.remove("s7videoviewer_nosocial"),i.classList.remove("s7device_landscape"),i.classList.remove("s7touchinput"),i.classList.remove("s7size_small")),t&&t.querySelectorAll(".badge-btn").forEach((e=>e.remove())),$("html").removeClass("overflow-hidden"),_fnPageScrollState?(document.body.style.overflow=_fnPageScrollState.overflow,document.body.style.position=_fnPageScrollState.position,document.body.style.top=_fnPageScrollState.top,n||void 0===_fnPageScrollState.scrollY||window.scrollTo(0,_fnPageScrollState.scrollY),_fnPageScrollState=null):$("html, body").css("overflow","auto"),o&&requestAnimationFrame((()=>{o.scrollIntoView({behavior:"auto",block:"start",inline:"nearest"})}))}function getOrdinalSuffix(e){const t=e%10,n=e%100;return 1===t&&11!==n?e+"st":2===t&&12!==n?e+"nd":3===t&&13!==n?e+"rd":e+"th"}initFuncInVideos(),window.initFunctionalInsightVideos=initFuncInVideos,$(".fn-insight-videos .videos").length&&window.IFXScene7VideoViewer.schedule(),$(document).on("click",".close",(function(){closePopup(this)})),$(document).on("keydown",(function(e){27===e.keyCode&&closePopup()})),hideCardText(),$(document).on("click",".swiper-button-prev-funIns, .swiper-button-next-funIns",(function(e,t){hideCardText()})),Math.max.apply(null,$("div.swiper-slide").map((function(){return $(this).height()})).get()),handleBadgeContent(),$(".functional-insight-video-carousel-component").each((function(e,t){const n=$(t).find(".data-attributes").data("uniqueid");setEqualCardBodyHeight(t),$(".swiper-button-next-funIns-"+n).on("click",(function(e){getActiveIndex(e.target)<$(".articlecarousel-container").find(".swiper-slide").length?(handleBadgeContent(),handleSlideTranslate3D(e)):$(this).addClass("swiper-button-disabled")})),$(".swiper-button-prev-funIns-"+n).on("click",(function(e){handleBadgeContent(),handleSlideTranslate3D(e)}))})),$(".date-style").each((function(){let e=$(this)?.text()?.trim()?.split("-"),t=e[0]||null,n=e[1]||null;if(t&&n){let e=function(e,t){const n=new Date(e),o=new Date(t),i=n.getMonth(),a=o.getMonth(),s=n.getFullYear(),r=o.getFullYear(),l=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sept","Oct","Nov","Dec"];return o&&n.toDateString()!==o.toDateString()?i===a&&s===r?`${l[i]} ${getOrdinalSuffix(n.getDate())} - ${getOrdinalSuffix(o.getDate())}, ${s}`:s===r?`${l[i]} ${getOrdinalSuffix(n.getDate())} - ${l[a]} ${getOrdinalSuffix(o.getDate())}, ${s}`:`${l[i]} ${getOrdinalSuffix(n.getDate())}, ${s} - ${l[a]} ${getOrdinalSuffix(o.getDate())}, ${r}`:function(e){const t=new Date(e),n=t.getDate(),o=t.toLocaleString("default",{month:"short"}),i=t.getFullYear();return`${o} ${getOrdinalSuffix(n)}, ${i}`}(e)}(t,n);$(this).text(e)}})),$(window).on("resize",(function(){$(".functional-insight-video-carousel-component").each((function(){setEqualCardBodyHeight(this)}))}))})),window.addEventListener("resize",(function(e){handleBadgeContent()}),!0),$(document).ready((function(){const e=new URLSearchParams(window.location.search);e.has("video")&&openSharedVideo(decodeURIComponent(e.get("video")))})),$(document).on("click",".share-copy-link",(function(e){e.preventDefault(),e.stopPropagation();const t=getVideoShareUrl();t&&(navigator.clipboard.writeText(t),$(".video-share-menu").removeClass("active"))}));const FN_INSIGHT_SOCIAL_SHARE=[{selector:".share-facebook",baseUrl:"https://www.facebook.com/sharer/sharer.php?u="},{selector:".share-linkedin",baseUrl:"https://www.linkedin.com/sharing/share-offsite/?url="},{selector:".share-twitter",baseUrl:"https://twitter.com/intent/tweet?url="}];function playVideo(e){const t=$(e).find(".video-container").first(),n=t.find(".videos").first(),o=t.find(".exclusive-video");if(!(n.length&&!isFunctionalInsightVideoGated(n[0])||Boolean(getCookie("IS_LOGGED_IN"))&&Boolean(window?.userObject))){const m=o[0]||n[0];return void(m&&(m.id||(m.id=`fn_insight_video_${$(e).attr("data-videoId")||Date.now()}`),openLoginSigninPopup(m,"video")))}o.remove();var i=$(e).find(".video-container").find(".videos").attr("id");const a=$(e).find(".video-container").find(".videos").attr("data-scene7fileavs");var s=$(e).find(".video-container").find(".videos").attr("data-url"),r=$(e).find(".video-container").find(".videos").attr("data-tag"),l=$(e).find(".video-container").find(".videos").attr("data-date"),d=$(e).find(".video-container").find(".videos").attr("data-des");$(e).find(".video-container").find(".videos").attr("data-videoduration"),$(e).find(".video-container").find(".videos").attr("poster");const c=/\,|\;|\:|\//,u=$(e).attr("data-videoId");$(".model-pop").attr("data-videoId",u);const f=new URLSearchParams(window.location.search).has("video"),h=document.body;for(_fnPageScrollState={overflow:h.style.overflow,position:h.style.position,top:h.style.top,scrollY:window.scrollY||window.pageYOffset||0},h.style.overflow="hidden",f||(h.style.position="fixed",h.style.top=-_fnPageScrollState.scrollY+"px",h.style.left="0",h.style.right="0"),$("html").addClass("overflow-hidden"),document.querySelector(".model-pop").showModal();_fnCleanupCallbacks.length>0;){const g=_fnCleanupCallbacks.pop();try{g()}catch(e){}}document.querySelector(".model-pop .model-content .model-header .heading-01").innerText=s,document.querySelector(".model-pop .model-content .model-header p").innerText=d;const p=document.querySelector(".model-pop .s7-modal-viewer");if(p){if(_fnS7ModalViewer){try{_fnS7ModalViewer.dispose()}catch(I){}_fnS7ModalViewer=null}p.innerHTML="",p.id="fn-s7-video-modal-container-"+Date.now();const v=i&&i.includes("-AVS")?i:a||i||"";let w;w=v.includes("https")?v.substring(v.indexOf("content")+8):v.includes("/content/dam/")?v.replace("/content/dam/",""):v;const y=getFunctionalInsightVideoUrls(v);let S=0;const b=20,tryInitScene7=function(){if(S+=1,!window.s7viewers||!window.s7viewers.VideoViewer)return void(S<b&&setTimeout(tryInitScene7,100));const e=document.querySelector(".model-pop .s7-modal-viewer");if(!e)return;const t=e.parentElement?e.parentElement.clientWidth:0;!t||t<10?S<b&&setTimeout(tryInitScene7,100):(e.style.width="100%",e.style.maxWidth="100%",e.style.height="auto",e.style.aspectRatio="16 / 9",_fnS7ModalViewer=new s7viewers.VideoViewer,_fnS7ModalViewer.setContainerId(e.id),_fnS7ModalViewer.setParam("serverurl",y.serverUrl),_fnS7ModalViewer.setParam("videoserverurl",y.videoServerUrl),_fnS7ModalViewer.setAsset(w),_fnS7ModalViewer.setParam("config","Scene7SharedAssets/Universal_HTML5_Video"),_fnS7ModalViewer.setParam("contenturl","https://assets.infineon.com/skins/"),_fnS7ModalViewer.setParam("autoplay",!1),_fnS7ModalViewer.setParam("preload",isWeChatBrowser()?"1":"0"),_fnS7ModalViewer.init(),_fnCleanupCallbacks.push(lockScene7CaptionWrapper(e.id)),_fnCleanupCallbacks.push(addWeixinJSBridgeHandler(e.id)))};window.IFXScene7VideoViewer.load().catch((function(e){})),setTimeout(tryInitScene7,100)}if(null==l);else{const _=/\s|\,|\n|\//;function getDaySuffix(e){const t=parseInt(e,10),n={1:"st",2:"nd",3:"rd"};return`${e}${n[t]&&![11,12,13].includes(t)?n[t]:"th"}`}function getMonth(e){return C[parseInt(e,10)]}const C=["0","Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];if(/^(Jan|Feb|March|April|May|June|July|Aug|Sep|Oct|Nov|Dec)\s\d{2},\s\d{4}$/.test(l)){const x=l.split(_);if(Boolean(x)){const k=`${x[0]} ${getDaySuffix(x[1])},   ${x[3]} `;document.querySelector(".model-pop .model-content .model-meta-date .date-model").innerText=k}}else if(/^\d{2}\s(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec),\s\d{4}$/.test(l)){const M=l.split(_);if(Boolean(M)){const V=`${M[1]} ${getDaySuffix(M[0])},   ${M[3]} `;document.querySelector(".model-pop .model-content .model-meta-date .date-model").innerText=V}}else if(/^\d{4}\s(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s\d{2}$/.test(l)){const A=l.split(_);if(Boolean(A)){const D=`${A[1]} ${getDaySuffix(A[2])},   ${A[0]} `;document.querySelector(".model-pop .model-content .model-meta-date .date-model").innerText=D}}else if(/^\d{4}\/\d{2}\/\d{2}$/.test(l)){const P=l.split(_);if(Boolean(P)){const B=`${C[getMonth(P[1])]} ${getDaySuffix(P[2])},   ${P[0]} `;document.querySelector(".model-pop .model-content .model-meta-date .date-model").innerText=B}}else if(/^(((0[1-9]|[12][0-9]|30)[-/]?(0[13-9]|1[012])|31[-/]?(0[13578]|1[02])|(0[1-9]|1[0-9]|2[0-8])[-/]?02)[-/]?[0-9]{4}|29[-/]?02[-/]?([0-9]{2}(([2468][048]|[02468][48])|[13579][26])|([13579][26]|[02468][048]|0[0-9]|1[0-6])00))$/.test(l)){const L=l.split(_);if(Boolean(L)){const T=`${getMonth(L[1])} ${getDaySuffix(L[0])},   ${L[2]} `;document.querySelector(".model-pop .model-content .model-meta-date .date-model").innerText=T}}else if(/^(((0[13-9]|1[012])[-/]?(0[1-9]|[12][0-9]|30)|(0[13578]|1[02])[-/]?31|02[-/]?(0[1-9]|1[0-9]|2[0-8]))[-/]?[0-9]{4}|02[-/]?29[-/]?([0-9]{2}(([2468][048]|[02468][48])|[13579][26])|([13579][26]|[02468][048]|0[0-9]|1[0-6])00))$/.test(l)){const U=l.split(_);if(Boolean(U)){const q=`${C[getMonth(U[0])]} ${getDaySuffix(U[1])},  ${U[2]} `;document.querySelector(".model-pop .model-content .model-meta-date .date-model").innerText=q}}}if(null==r);else{const E=r.split(c);if(E&&E.length>0)for(j=0;j<E.length;j++){let F=document.createElement("button");F.setAttribute("class","badge-btn"),F.innerText=E[j],Boolean(E[j])&&document.querySelector(".model-pop .model-content .model-meta-date .model-badge").appendChild(F)}}}function videoplay(){const e=document.getElementById("video-model");let t=!1,n=null;function startPlayback(){document.querySelector(".video-play-button").style.display="none",e.setAttribute("controls",""),e.play()}startPlayback(),e.onended=function(){document.querySelector(".video-play-button").style.display="block",e.removeAttribute("controls")},e.onpause=function(){n&&clearTimeout(n),n=setTimeout((()=>{t||e.ended||(document.querySelector(".video-play-button").style.display="block",e.removeAttribute("controls")),n=null}),100)},e.addEventListener("seeking",(function(){t||(t=!0,document.querySelector(".video-play-button").style.display="none",n&&clearTimeout(n))})),e.addEventListener("seeked",(function(){t=!1,startPlayback(),n&&clearTimeout(n)}))}function initializeFunctionalInsightContent(){window.initFunctionalInsightVideos?.(),handleBadgeContent(),loadswiperFninsight(),$(".functional-insight-video-carousel-component").each((function(e,t){setEqualCardBodyHeight(t)}))}FN_INSIGHT_SOCIAL_SHARE.forEach((function(e){$(document).on("click",e.selector,(function(t){t.preventDefault();const n=getVideoShareUrl();n&&window.open(e.baseUrl+encodeURIComponent(n),"_blank","width=600,height=500")}))})),$(document).on("click",".share-wechat",(function(e){e.preventDefault(),e.stopPropagation();const t=getVideoShareUrl();t&&"function"==typeof window.openWeChatModal&&(window.openWeChatModal(t),$(".video-share-menu").removeClass("active"))})),$(document).on("click",".share-email",(function(e){e.preventDefault();const t=getVideoShareUrl();if(!t)return;const n=encodeURIComponent(document.title),o=encodeURIComponent("Check out this video: "+t);window.location.href="mailto:?subject="+n+"&body="+o})),$(".video-share-btn").on("click",(function(e){e.stopPropagation(),$(".video-share-menu").toggleClass("active")})),$(document).on("click",(function(e){$(e.target).closest(".share-facebook, .share-linkedin, .share-twitter, .share-wechat, .share-email").length||$(".video-share-menu").removeClass("active")})),$(document).ready((function(){loadswiperFninsight();let e=!1;const t=new MutationObserver((function(t){t.some((function(e){return Array.from(e.addedNodes).some((function(e){if(!(e instanceof Element))return!1;if(e.matches(".functional-insight-video-carousel-component")||e.querySelector(".functional-insight-video-carousel-component"))return!0;const t=e.matches(".swiper, .swiper-wrapper, .swiper-slide, .videos")||e.querySelector(".swiper, .swiper-wrapper, .swiper-slide, .videos");return Boolean(t&&e.closest(".functional-insight-video-carousel-component"))}))}))&&!e&&(e=!0,window.requestAnimationFrame((function(){e=!1,initializeFunctionalInsightContent()})))}));document.body&&t.observe(document.body,{childList:!0,subtree:!0})})),$(document).on("at-content-rendering-succeeded",(function(){initializeFunctionalInsightContent()})),$(document).ready((function(e){let t=$(".functionalinsight-container").data("login");const n=window?.userObject;function eventRegDatalayer(e,t,n){if(document.getElementById("functionalinsight-datalayer")){let o={},i=$(t.target)[0]?.dataset?.eventid;window.dataLayer=window.dataLayer||[],window.dataLayer.push({event:e,eventLabel:n?t.title:$(t.target).closest(".card-body")?.find(".card-title")?.attr("data-label-en").trim(),eventSource:document.querySelector("#functionalinsight-datalayer")?.getAttribute("data-componentsource")||"",eventSourceLabel:document.querySelector(".section-title.dynamicAnchors")?.dataset?.labelEn,eventID:(n?t.id:i)??""}),"event_registration_intent"===e&&(o.assetID=i??"",o.assetlabel=$(t.target).closest(".card-body")?.find(".card-title")?.attr("data-label-en").trim()??"",o.componentName=document.querySelector("#functionalinsight-datalayer")?.getAttribute("data-componentsource")||"",document.cookie="gatedInfo ="+encodeURIComponent(JSON.stringify(o))+"; path=/; domain="+window.location.hostname.split(".").slice(-2).join("."))}}!localStorage.getItem("rampOffClicked")&&function(){let e=JSON.parse(localStorage.getItem("reg_eventFUNC"));null!==e&&(flag=null!==e.title&&n,flag&&($("#functionalInsightsRegSuccessModal").modal("show"),eventRegDatalayer("event_registration_success",e,!0),eventRegDatalayer("event_registration",e,!0)))}(),$(document).off("click",".functional-insight-video-carousel-component .button-register").on("click",".functional-insight-video-carousel-component .button-register",(function(e){localStorage.removeItem("rampOffClicked"),e.preventDefault();const o=$(this).attr("data-registration-type");if("externalLinkRegistration"==o){const e=$(this).attr("data-link");e&&window.open(e,"_blank")}else if("noRegistration"==o){const e=$(this).attr("data-link");e&&window.open(e,"_blank")}else if("pingRegistration"==o){const o=$(this);if(n){if(n){var i,a=$(".articlecarousel-container").data("homepath")+".eventregister."+document.documentElement.lang+".json";$.ajax({type:"GET",url:"/libs/granite/csrf/token.json",contentType:"application/json; charset=utf-8",success:function(t){i=t.token,$.ajax({url:a,method:"POST",data:JSON.stringify({eventId:o.attr("data-eventid")}),contentType:"application/json; charset=utf-8",headers:{"CSRF-Token":i}}).then((function(t,n,i){if(200===i.status)if(t.redirect){const e={id:o.attr("data-eventid"),title:o.attr("data-eventtitle")};localStorage.setItem("reg_eventFUNC",JSON.stringify(e)),window.location.href=t.redirect}else $("#functionalInsightsSuccessModal").modal("show"),eventRegDatalayer("event_registration",e,!1)}))},error:function(e,t){}})}}else{let n=JSON.parse($(document).find(".popup-data").text()),o=n?.event_registration??n.default,i=o?.title,a=o?.description;$(document).find("#eventRegistrationModal .login-register-heading").text(i),$(document).find("#eventRegistrationModal .login-register-description").text(a),$("#eventRegistrationModal").modal("show"),$(this).attr("data-eventTitle");const s=t+"?eventID="+$(this).attr("data-eventId")+"&originURL="+window.location.pathname+"&action=lg_er__"+$(this).attr("data-eventId"),r=t+"?eventID="+$(this).attr("data-eventId")+"&originURL="+window.location.pathname+"&action=rg_er__"+$(this).attr("data-eventId");$(".modal-login").attr("href",s),$(".modal-login").attr("data-id",$(this).attr("data-eventId")),$(".modal-login").attr("data-eventtitle",$(this).attr("data-eventTitle")),$(".modal-register").attr("href",r),$(".modal-register").attr("data-id",$(this).attr("data-eventId")),$(".modal-register").attr("data-eventtitle",$(this).attr("data-eventTitle")),eventRegDatalayer("event_registration_intent",e,!1)}}})),$(document).on("click",".modal-register, .modal-login",(function(e){e.preventDefault();const t=$(this).attr("href"),n=$(this).attr("data-id");window.open(t,"_self"),$(".button-register[data-eventId="+n+"]").attr("data-target","#alreadyRegModal");const o={id:$(this).attr("data-id"),title:$(this).attr("data-eventtitle")};localStorage.setItem("reg_eventFUNC",JSON.stringify(o))})),$(".functionalInsightsRegSuccessModalCloseBtn").on("click",(function(e){localStorage.removeItem("reg_eventFUNC"),$("#functionalInsightsRegSuccessModal").modal("hide")})),$(".functionalInsightsSuccessModalCloseBtn").on("click",(function(e){$("#functionalInsightsSuccessModal").modal("hide")}))}));
// Bookmark & Notification Events
$(document).ready(function () {
  const openWeChatShareModal = function(url) {
    if (typeof window.openWeChatModal === 'function') {
      window.openWeChatModal(url);
      return;
    }

    return;
  };

  const pageMeta = window.dataLayer?.find(item => item.event === "pageMeta");
  const dataId = pageMeta?.page?.pageInfo?.productHierarchyId || "";

  if (dataId) {
    document.querySelectorAll(".page-data-js .notification-click-js, .page-data-js .bookmark-click-js")
      .forEach(el => el.setAttribute("data-productId", dataId));
  }
  const subTitle = document.title;
  $('.emailshare-link').click(function (e) {
    let shareOption = {};
    getShareDetails(shareOption,this);
    e.preventDefault();
    window.location.href = `mailto:?subject=${encodeURIComponent(subTitle)}&body=${encodeURIComponent(window.location.href)}`;
    shareCommon($(this)?.text(),shareOption.contentTypeValue,shareOption.componentName,shareOption.eventLabelValue);
    return false;
  });
  $('.fbshare-link').click(function (e) {
    let shareOption = {};
    getShareDetails(shareOption,this);
    e.preventDefault();
    $('.fbshare-link').attr('href',"https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(window.location.href) );
    window.open(this.href,'_blank', 'popup=1');
    shareCommon($(this)?.text(),shareOption.contentTypeValue,shareOption.componentName,shareOption.eventLabelValue);
    return false;
  });
  $('.linkedin-sharelink').click(function (e) {
    let shareOption = {};
    getShareDetails(shareOption,this);
    e.preventDefault();
    $('.linkedin-sharelink').attr('href',"http://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(window.location.href) );
    window.open(this.href,'_blank', 'popup=1');
    shareCommon($(this)?.text(),shareOption.contentTypeValue,shareOption.componentName,shareOption.eventLabelValue);
    return false;
  });
  $('[data-cmp-hook-pageshare="twitter-popup"]').click(function (e) {
    e.preventDefault();
    window.open(this.href,'_blank', 'popup=1');
    return false;
  });
  
  // WeChat Share Link - Opens modal with QR code
  $(document).off('click.pageshareWechat', '.wechat-sharelink').on('click.pageshareWechat', '.wechat-sharelink', function (e) {
    e.preventDefault();
    e.stopPropagation();
    openWeChatShareModal(window.location.href);
    return false;
  });
  
  $("#getCurrentURL").click(function (e) {
    e.preventDefault();
    navigator.clipboard.writeText(window.location.href);
  });
});
//dataLayer code for fb, linkedIn and email share
function getShareDetails(shareOption,element) {
  shareOption.type = $(element).closest('.share-dropdown-container')?.length;
  shareOption.componentName = shareOption.type? $(element).closest('.share-dropdown-container')?.attr('data-componentsource'): $(element).closest('.share-dropdown-container-ds')?.attr('data-componentsource');
  shareOption.contentTypeValue = shareOption.type ? $(element).closest('.share-dropdown-container')?.attr('data-contenttype'): $(element).closest('.share-dropdown-container-ds')?.attr('data-contenttype');
  shareOption.eventLabelValue = "";
  if (shareOption.contentTypeValue == "Page") {
    shareOption.eventLabelValue = window.location.pathname;
  }
}
function loadCustomSwiper(
  componentName,
  swiperContainer,
  breakpoints,
  carousel = "",
  slidesPerView = "auto"
) {
  const PRODUCT_CAROUSEL_TOUCH_LOCK_MIN_WIDTH = 992;
  const isProductCarouselDesktopViewport = () =>
    window.innerWidth >= PRODUCT_CAROUSEL_TOUCH_LOCK_MIN_WIDTH;
  const shouldIncludeBreakpoints =
    breakpoints && Object.keys(breakpoints).length > 0;
  $("." + componentName).each(function (index, elem) {
    if ($(elem).height() > 0) {
      const uniqueId = $(elem).find(".data-attributes").data("uniqueid");
      if (!uniqueId) {
        return;
      }

      const swiperSelector = `.${swiperContainer}-${uniqueId}`;
      const swiperElement = elem.matches(swiperSelector)
        ? elem
        : elem.querySelector(swiperSelector);
      if (!swiperElement || !swiperElement.querySelector(".swiper-wrapper")) {
        return;
      }

      if (swiperElement.swiper && !swiperElement.swiper.destroyed) {
        swiperElement.swiper.update();
        return;
      }

      let nextButtonSocial = document.querySelector(
        `.swiper-button-next-${uniqueId}`
      );
      let prevButtonSocial = document.querySelector(
        `.swiper-button-prev-${uniqueId}`
      );

      const swiper = new Swiper(swiperElement, {
        direction: "horizontal",
        loop: false,
        slidesPerView: slidesPerView,
        spaceBetween: 0,
        ...(carousel!=='teaserCard' && { spaceBetween: 16 }),
        navigation: {
          nextEl: nextButtonSocial,
          prevEl: prevButtonSocial,
        },
        ...(shouldIncludeBreakpoints && { breakpoints: breakpoints }),
        onAny(eventName, ...args) {
          switch (carousel) {
            case "functionalInsight":
              if (eventName == "beforeTransitionStart" && args[0].isEnd == true) {
                let carouselContainer = document.querySelectorAll(
                  ".swiper.news_highlights_carousel"
                );
                for (var i = 0; i < carouselContainer.length; i++) {
                  if (
                    Boolean(
                      carouselContainer[i].className.includes("reach_end")
                    ) == false &&
                    carouselContainer[i].querySelector(
                      ".buttons-wrapper .swiper-button-next-funIns.swiper-button-disabled"
                    )
                  ) {
                    carouselContainer[i].classList.add("reach_end");
                  }
                }
              } else if (
                eventName == "beforeTransitionStart" &&
                args[0].isEnd == false
              ) {
                let carouselContainerNew = document.querySelectorAll(
                  ".swiper.news_highlights_carousel"
                );

                for (var i = 0; i < carouselContainerNew.length; i++) {
                  if (
                    Boolean(
                      carouselContainerNew[i].className.includes("reach_end")
                    ) == true &&
                    Boolean(
                      carouselContainerNew[i].querySelector(
                        ".buttons-wrapper .swiper-button-next-funIns.swiper-button-disabled"
                      )
                    ) == false
                  ) {
                    carouselContainerNew[i].classList.remove("reach_end");
                  }
                }
              }
              break;
            case "article":
              if (eventName == "beforeTransitionStart" && args[0].isEnd == true) {
                let carouselContainer = document.querySelectorAll(
                  ".articleSwiper.news_highlights_carousel"
                );
                for (var i = 0; i < carouselContainer.length; i++) {
                  if (
                    Boolean(
                      carouselContainer[i].className.includes("reach_end")
                    ) == false &&
                    carouselContainer[i].querySelector(
                      ".buttons-wrapper .articleswiper-button-next.swiper-button-disabled"
                    )
                  ) {
                    carouselContainer[i].classList.add("reach_end");
                  }
                }
              } else if (
                eventName == "beforeTransitionStart" &&
                args[0].isEnd == false
              ) {
                let carouselContainerNew = document.querySelectorAll(
                  ".articleSwiper.news_highlights_carousel"
                );
                for (var i = 0; i < carouselContainerNew.length; i++) {
                  if (
                    Boolean(
                      carouselContainerNew[i].className.includes("reach_end")
                    ) == true &&
                    Boolean(
                      carouselContainerNew[i].querySelector(
                        ".buttons-wrapper .articleswiper-button-next.swiper-button-disabled"
                      )
                    ) == false
                  ) {
                    carouselContainerNew[i].classList.remove("reach_end");
                  }
                }
              }
              break;
              case "package":
              if (eventName == "beforeTransitionStart" && args[0].isEnd == true) {
                for (var i = 0; i < carouselContainer.length; i++) {
                  if (Boolean(carouselContainer[i].className.includes('reach_end')) == false && carouselContainer[i].querySelector(".buttons-wrapper .p-swiper-button-next.swiper-button-disabled")) {
                    carouselContainer[i].classList.add("reach_end")
                  }
                }
              }
              else if (eventName == "beforeTransitionStart" && args[0].isEnd == false) {
                let carouselContainerNew = document.querySelectorAll(".package-related-carousel.news_highlights_carousel");
                for (var i = 0; i < carouselContainerNew.length; i++) {
                  if (Boolean(carouselContainerNew[i].className.includes('reach_end')) == true && Boolean(carouselContainerNew[i].querySelector(".buttons-wrapper .p-swiper-button-next.swiper-button-disabled")) == false) {
                    carouselContainerNew[i].classList.remove("reach_end")
                  }
                }
              }
              break;
            case "functionalRelated":
              if (eventName == "beforeTransitionStart" && args[0].isEnd == true) {
                let carouselContainer = document.querySelectorAll(".relAppSwiper.related_application_carousel");
                for (var i = 0; i < carouselContainer.length; i++) {
                  if (Boolean(carouselContainer[i].className.includes('reach_end')) == false && carouselContainer[i].querySelector(".buttons-wrapper .relAppswiper-button-next.swiper-button-disabled")) {
                    carouselContainer[i].classList.add("reach_end")
                  }
                }
              }
              else if (eventName == "beforeTransitionStart" && args[0].isEnd == false) {
                let carouselContainerNew = document.querySelectorAll(".relAppSwiper.related_application_carousel");
                for (var i = 0; i < carouselContainerNew.length; i++) {
                  if (Boolean(carouselContainerNew[i].className.includes('reach_end')) == true && Boolean(carouselContainerNew[i].querySelector(".buttons-wrapper .relAppswiper-button-next.swiper-button-disabled")) == false) {
                    carouselContainerNew[i].classList.remove("reach_end")
                  }
                }
              }
              break;
          }
        },
        on: {
          slideChange: function () {
            switch (carousel) {
           case "marketing":
    const currentmarIndex = swiper.activeIndex;
    let screenmarWidth = window.screen.availWidth;
    if (screenmarWidth <= 767) {
        swiper.slideTo(currentmarIndex, 0);  
    } else {
        swiper.wrapperEl.style.transform = "";
        swiper.update();
    }
    break;

              case "functionalRelated":
                const currentIndex = swiper.activeIndex;
                let screenWidth = window.screen.availWidth;
                let translateX = 0;
                if (screenWidth >= 1300) {
                  translateX = -currentIndex * 399;
                } else if (screenWidth >= 1024 && screenWidth < 1300) {
                  translateX = -currentIndex * 599;
                } else if (screenWidth <= 767) {
                  translateX = -currentIndex * 312;
                } else {
                  translateX = -currentIndex * 343;
                }
                let translateY = 0;
                let translateZ = 0;
                swiper.wrapperEl.style.transform = `translate3d(${translateX}px, ${translateY}px, ${translateZ}px)`;
                break;
              case 'teasercard':
                break;
              case 'package':
                const currentIndexPkg = swiper.activeIndex;
                let screenWidthPkg = window.screen.availWidth;
                let translateXPkg = 0
                if (screenWidthPkg >= 991) {
                  translateXPkg = -currentIndexPkg * 272;
                } else {
                  translateXPkg = -currentIndexPkg * 343;
                }
                let translateYPkg = 0;
                let translateZPkg = 0;
                swiper.wrapperEl.style.transform = `translate3d(${translateXPkg}px, ${translateYPkg}px, ${translateZPkg}px)`;
                break;
              case "productCarousel":
                break;
              default:
                let screenWidthDflt = window.screen.availWidth;

                if (screenWidthDflt < 1024) {
                  updateTranslateX(this);
                }
                updateNavigationState(this);
                break;
            }

          },
          resize: function () {
            if (carousel === "functionalInsight") {
                let desktopActiveIndex = this.activeIndex;
                if (window.screen.availWidth > 991) {
                    this.slideTo(desktopActiveIndex - 1, 0);
                    this.slideTo(desktopActiveIndex, 0);
                }
            }
          },
          snapGridLengthChange: function() {
              switch (carousel) {
              case "marketing":
                  if (this.snapGrid.length != this.slidesGrid.length) {
                      this.snapGrid = this.slidesGrid.slice(0);
                  }
                  break;
              case "productCarousel":
                  this.snapGrid = this.slidesGrid.slice(0);
                  break;
              }
          },
          afterInit: function() {
              if (carousel === "productCarousel") {
                  this.snapGrid = this.slidesGrid.slice(0);
                if (isProductCarouselDesktopViewport()) {
                      this.allowTouchMove = false;
                      this.params.allowTouchMove = false;
                  } else {
                      this.allowTouchMove = true;
                      this.params.allowTouchMove = true;
                  }
              }
          },
          transitionEnd: function() {
              if (carousel !== 'productCarousel' || isProductCarouselDesktopViewport()) return;
              const swiperInst = this;
              const slides = swiperInst.slides;
              const wrapperRect = swiperInst.el.getBoundingClientRect();
              const lastSlide = slides[slides.length - 1];
              if (lastSlide) {
                  const lastRect = lastSlide.getBoundingClientRect();
                  if (lastRect.right <= wrapperRect.right + 1) {
                      swiperInst.allowSlideNext = false;
                  } else {
                      swiperInst.allowSlideNext = true;
                  }
              }
          },
          beforeTransitionStart: function(speed) {
              if (carousel !== 'productCarousel') return;
              const slides = this.slides;
              const activeIdx = this.activeIndex;
              const space = this.params.spaceBetween || 0;
              let tx = 0;
              for (let i = 0; i < activeIdx; i++) {
                  tx -= slides[i].offsetWidth + space;
              }
              this.wrapperEl.style.transform = `translate3d(${tx}px, 0px, 0px)`;
          },
          // touchMove: function () {
          //   let screenWidth = window.screen.availWidth;
          //   let swiperLength = this.slides.length;

          //   screenWidth > 767
          //     ? customSwipeTouch(this, swiperLength - 2)
          //     : customSwipeTouch(this, swiperLength - 1);
          // },
        },
      });

      swiper.on("slideNextTransitionStart", function (e) {
        handleSlideTranslate3D(e);
      });
      swiper.on("slidePrevTransitionStart", function (e) {
        handleSlideTranslate3D(e);
      });

      function handleSlideTranslate3D(e) {
        if (carousel === "functionalInsight") {
          let index = getActiveIndex(e.el);
          if (index === -1) {
            index = 0;
          }
          let elem = $(e?.el).find(".functional-insight-video-carousel");
          if ($(window).width() > 767 && $(window).width() < 992) {
            $(elem).css(
              "transform",
              `translate3d(${-($(".swiper-slide").width() + 16) * index
              }px, 0px, 0px)`
            );
          } else if ($(window).width() <= 767) {
            $(elem).css(
              "transform",
              `translate3d(${-($(".swiper-slide").width() + 16) * index
              }px, 0px, 0px)`
            );
          } else {
            $(elem).css("transform", `translate3d(${-295 * index}px, 0px, 0px)`);
          }
        }
      }

      function customSwipeTouch(swiperr, lastSlide) {
        const $nextButton = $(
          "." + swiperContainer + " .swiper-button-next-social"
        );
        let currIndex = swiperr.activeIndex;

        if (currIndex >= lastSlide) {
          $nextButton.addClass("swiper-button-disabled");
          swiperr.allowSlideNext = false;
        } else {
          $nextButton.removeClass("swiper-button-disabled");
          swiperr.allowSlideNext = true;
          updateNavigationState(swiperr);
        }
      }

      // Update navigation button states
      function updateNavigationState(swiperr) {
        const prevButton = document.querySelector(
          `.${swiperContainer}-${uniqueId} .swiper-button-prev-${uniqueId}`
        );
        const nextButton = document.querySelector(
          `.${swiperContainer}-${uniqueId} .swiper-button-next-${uniqueId}`
        );

        if (prevButton) {
          prevButton.disabled = swiperr.isBeginning;
          prevButton.classList.toggle("swiper-button-disabled", swiperr.isBeginning);
        }

        if (nextButton) {
          nextButton.disabled = swiperr.isEnd;
          nextButton.classList.toggle("swiper-button-disabled", swiperr.isEnd);
        }

        // Force update of navigation state
        swiperr.update();

      }

      // Dynamically calculate and apply translateX
    function updateTranslateX(swiperr) {
        const swiperWrapper = document.querySelector(`.${swiperContainer}-${uniqueId} .swiper-wrapper`);
        const swiperSlides = document.querySelectorAll(`.${swiperContainer}-${uniqueId} .swiper-slide`);

        const activeIndex = swiperr.activeIndex;
        let translateX = 0;
        
        for (let i = 0; i < activeIndex; i++) {
        const slideWidth = swiperSlides[i].offsetWidth;
        const marginRight = parseInt(getComputedStyle(swiperSlides[i]).marginRight) || 0;
        translateX -= (slideWidth + marginRight);
        }     
       requestAnimationFrame(() => {
        swiperWrapper.style.transform = `translate3d(${translateX}px, 0px, 0px)`;
        });
        } 
      $(elem).data('swiper-instance', swiper)
        if (carousel !== "marketing" && swiper.wrapperEl) {
          swiper.translateTo(0, 0);
        }
    }
  });
}
(function (window, document) {
    "use strict";

    if (window.IFXScene7VideoViewer) return;

    let scene7VideoViewerPromise = null;
    let scene7VideoViewerScheduled = false;
    const scene7VideoViewerScriptSrc = "https://assets.infineon.com/s7viewers/html5/js/VideoViewer.js";

    function load() {
        if (scene7VideoViewerPromise) return scene7VideoViewerPromise;
        if (window.s7viewers && window.s7viewers.VideoViewer) return Promise.resolve();

        scene7VideoViewerPromise = new Promise(function (resolve, reject) {
            const existingScript = document.querySelector('script[src="' + scene7VideoViewerScriptSrc + '"]') || document.querySelector('script[src*="VideoViewer.js"]');
            if (existingScript) {
                resolve();
                return;
            }

            const script = document.createElement("script");
            script.src = scene7VideoViewerScriptSrc;
            script.addEventListener("load", resolve, { once: true });
            script.addEventListener("error", function () {
                reject(new Error("Scene7 VideoViewer bootstrap failed to load."));
            }, { once: true });
            document.body.appendChild(script);
        }).catch(function (error) {
            scene7VideoViewerPromise = null;
            throw error;
        });

        return scene7VideoViewerPromise;
    }

    function schedule() {
        if (scene7VideoViewerScheduled) return;

        scene7VideoViewerScheduled = true;

        const loadWhenIdle = function () {
            const loadScene7 = function () {
                load().catch(function () {});
            };

            if ("requestIdleCallback" in window) {
                window.requestIdleCallback(loadScene7, { timeout: 3000 });
            } else {
                window.setTimeout(loadScene7, 0);
            }
        };

        if (document.readyState === "complete") {
            loadWhenIdle();
        } else {
            window.addEventListener("load", loadWhenIdle, { once: true });
        }
    }

    window.IFXScene7VideoViewer = {
        load: load,
        schedule: schedule
    };
})(window, document);
