/*
 * TB Journal - Suche, Sortierung und Ladeanzeige
 * TB Journal - Search, Sorting, and Loading Indicator
 */

(() => {
    "use strict";

    /* Helper function to get localised text */
    const t = (key, substitutions) =>
        browser.i18n.getMessage(key, substitutions) || key;

    const log = (...args) =>
        console.log("[TB-JOURNAL-UI]", ...args);

    let currentSort = "desc";
    let searchText = "";
    let observer = null;
    let processing = false;

    function getJournalList() {
        return document.getElementById("journalList");
    }

    function getJournalEntries() {
        const list = getJournalList();

        if (!list) {
            return [];
        }

        return Array.from(list.children).filter(element =>
            element.classList.contains("journal-entry")
        );
    }

    function getDateFromEntry(element) {
        const rawDate = element.dataset.date || "";
        const match = rawDate.match(/(\d{4})[-.]?(\d{2})[-.]?(\d{2})/);

        if (!match) {
            return 0;
        }

        return Number(
            match[1] + match[2] + match[3]
        );
    }

    function getSearchText(element) {
        return (element.textContent || "")
            .toLocaleLowerCase(browser.i18n.getUILanguage());
    }

    /*
     * ------------------------------------------------------------
     * Ladeanzeige
     * Loading Indicator
     * ------------------------------------------------------------
     */

    function getStatusElement() {
        return document.getElementById("journalLoadingStatus");
    }

    function setLoadingStatus(text, loading = false) {
        const status = getStatusElement();

        if (!status) {
            return;
        }

        status.textContent = text;
        status.style.color = loading ? "#555" : "#666";
    }

    function createLoadingStatus() {
        if (document.getElementById("journalLoadingStatus")) {
            return;
        }

        const list = getJournalList();

        if (!list) {
            return;
        }

        const status = document.createElement("div");

        status.id = "journalLoadingStatus";
        status.style.fontSize = "13px";
        status.style.color = "#666";
        status.style.margin = "8px 0";

        list.parentNode.insertBefore(status, list);

        setLoadingStatus(t("noJournalsLoaded"));
    }

    function updateLoadedCountStatus(count) {
        const key = count === 1
            ? "journalsLoadedOne"
            : "journalsLoadedMany";

        setLoadingStatus(t(key, [String(count)]));
    }

    /*
     * ------------------------------------------------------------
     * Suche
     * Search
     * ------------------------------------------------------------
     */

    function applyFilter() {
        const entries = getJournalEntries();

        const query = searchText
            .trim()
            .toLocaleLowerCase(browser.i18n.getUILanguage());

        entries.forEach(entry => {
            const visible =
                !query ||
                getSearchText(entry).includes(query);

            entry.style.display = visible ? "" : "none";
        });
    }

    /*
     * ------------------------------------------------------------
     * Sortierung
     * Sorting
     * ------------------------------------------------------------
     */

    function applySort() {
        if (processing) {
            return;
        }

        const list = getJournalList();

        if (!list) {
            return;
        }

        const entries = getJournalEntries();

        if (entries.length < 2) {
            applyFilter();
            return;
        }

        const sorted = [...entries].sort((a, b) => {
            const dateA = getDateFromEntry(a);
            const dateB = getDateFromEntry(b);

            if (currentSort === "asc") {
                return dateA - dateB;
            }

            return dateB - dateA;
        });

        /*
         * Nur DOM verändern, wenn die Reihenfolge tatsächlich
         * geändert werden muss.
         *
         * Das ist wichtig, damit der MutationObserver keine
         * Endlosschleife erzeugt.
         *
         * Only modify the DOM if the order actually needs to change.
         * This prevents the MutationObserver from entering an infinite loop.
         */
        let changed = false;

        for (let i = 0; i < entries.length; i++) {
            if (entries[i] !== sorted[i]) {
                changed = true;
                break;
            }
        }

        if (changed) {
            processing = true;

            sorted.forEach(entry => {
                list.appendChild(entry);
            });

            processing = false;
        }

        applyFilter();

        log(
            t("logUiSortOrder",
                [t(currentSort === "asc" ? "logSortAsc" : "logSortDesc")]
            )
        );
    }

    function updateSortButtons() {
        const asc = document.getElementById("journalSortAsc");
        const desc = document.getElementById("journalSortDesc");

        if (!asc || !desc) {
            return;
        }

        asc.disabled = currentSort === "asc";
        desc.disabled = currentSort === "desc";
    }

    /*
     * ------------------------------------------------------------
     * Such- und Sortierleiste
     * Search and Sort Controls
     * ------------------------------------------------------------
     */

    function createControls() {
        if (document.getElementById("journalUiControls")) {
            return;
        }

        const list = getJournalList();

        if (!list) {
            return;
        }

        const controls = document.createElement("div");

        controls.id = "journalUiControls";

        controls.style.display = "flex";
        controls.style.flexWrap = "wrap";
        controls.style.gap = "8px";
        controls.style.alignItems = "center";
        controls.style.marginBottom = "10px";

        /*
         * Suche
         * Search
         */

        const search = document.createElement("input");

        search.id = "journalSearch";
        search.type = "search";
        search.placeholder = t("searchJournalsPlaceholder");
        search.autocomplete = "off";

        search.style.flex = "1";
        search.style.minWidth = "220px";
        search.style.maxWidth = "450px";
        search.style.padding = "5px 8px";

        search.addEventListener("input", () => {
            searchText = search.value;
            applyFilter();
        });

        /*
         * Aufsteigend
         * Ascending
         */

        const asc = document.createElement("button");

        asc.id = "journalSortAsc";
        asc.type = "button";
        asc.textContent = t("sortDateAscBtn");

        asc.addEventListener("click", () => {
            currentSort = "asc";
            applySort();
            updateSortButtons();
        });

        /*
         * Absteigend
         * Descending
         */

        const desc = document.createElement("button");

        desc.id = "journalSortDesc";
        desc.type = "button";
        desc.textContent = t("sortDateDescBtn");

        desc.addEventListener("click", () => {
            currentSort = "desc";
            applySort();
            updateSortButtons();
        });

        controls.appendChild(search);
        controls.appendChild(asc);
        controls.appendChild(desc);

        /*
         * Controls vor die Journale setzen.
         * Place controls above the journal list.
         */

        list.parentNode.insertBefore(controls, list);

        updateSortButtons();

        log(t("logControlsCreated"));
    }

    /*
     * ------------------------------------------------------------
     * Beobachtung der Journal-Liste
     * Observe Journal List
     * ------------------------------------------------------------
     */

    function startObserver() {
        const list = getJournalList();

        if (!list || observer) {
            return;
        }

        observer = new MutationObserver(() => {

            if (processing) {
                return;
            }

            /*
             * Nicht sofort mehrfach sortieren.
             * Erst warten, bis journal.js mit dem Rendern fertig ist.
             * Do not sort immediately multiple times.
             * Wait until journal.js finishes rendering.
             */
            clearTimeout(startObserver.timer);

            startObserver.timer = setTimeout(() => {

                const entries = getJournalEntries();

                if (entries.length > 0) {
                    updateLoadedCountStatus(entries.length);

                    applySort();
                    updateSortButtons();
                }

            }, 100);

        });

        /*
         * Nur direkte Kinder beobachten.
         * KEIN subtree:true!
         * Observe direct children only.
         * NO subtree:true!
         */
        observer.observe(list, {
            childList: true
        });

        log(t("logObserverActivated"));
    }

    /*
     * ------------------------------------------------------------
     * Klick auf "Alle Journale laden"
     * Connect "Load All Journals" Button
     * ------------------------------------------------------------
     */

    function connectLoadButton() {
        const button = document.getElementById("loadVJournalsButton");

        if (!button) {
            return;
        }

        if (button.dataset.tbJournalUiConnected === "1") {
            return;
        }

        button.dataset.tbJournalUiConnected = "1";

        button.addEventListener("click", () => {
            setLoadingStatus(t("loadingJournalsStatus"), true);
        });

        log(t("logLoadButtonConnected"));
    }

    /*
     * ------------------------------------------------------------
     * Initialisierung
     * Initialization
     * ------------------------------------------------------------
     */

    function initialize() {
        const list = getJournalList();

        if (!list) {
            log(t("logJournalListUnavailable"));
            return;
        }

        createLoadingStatus();
        createControls();
        connectLoadButton();
        startObserver();

        const entries = getJournalEntries();

        if (entries.length > 0) {
            updateLoadedCountStatus(entries.length);
            applySort();
        }

        log(t("logUiActivated"));
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initialize
        );
    } else {
        initialize();
    }

})();
