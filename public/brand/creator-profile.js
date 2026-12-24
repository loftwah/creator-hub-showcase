// Generated from checked TypeScript; edit src/browser or src/publisher.mts. MIT.
"use strict";
// Search keeps the visible section navigation in sync, including all-no-match.
const search = document.querySelector("#gallery-search");
if (search) {
    const sections = [
        ...document.querySelectorAll(".creator-section"),
    ];
    const reconcile = () => {
        for (const section of sections) {
            const visible = [
                ...section.querySelectorAll("[data-gallery-item]"),
            ].filter((item) => !item.hidden).length;
            section.hidden = visible === 0;
            const jump = document.querySelector('.creator-jump a[href="#' + section.id + '"]');
            if (jump)
                jump.hidden = section.hidden;
        }
    };
    // The shared navigation installs the item filter before this module runs.
    search.addEventListener("input", reconcile);
    reconcile();
}
// The independent reference guestbook accepts private postcard files.
// Only use authored links. Provider items may be withdrawn.
const destination = "https://creator-hub-guestbook.loftwah.com/contribute";
const nav = document.querySelector(".creator-jump");
const topics = new Set();
for (const label of document.querySelectorAll('.creator-section [data-kind="link"] .creator-link-copy strong')) {
    const title = label.innerText.trim();
    if (title && title.length <= 100)
        topics.add(title);
}
if (location.origin === "https://creator-hub.loftwah.com" &&
    nav?.querySelector('a[href="' + destination + '"]') &&
    topics.size) {
    const panel = document.createElement("details");
    panel.style.cssText =
        "padding-block:12px;border-bottom:1px solid var(--border)";
    panel.innerHTML = `<summary style="cursor:pointer;padding-block:12px;font-weight:600">Write about a piece</summary>
 <p>Pick something that caught your eye. Download your note to keep it. Nothing is sent.</p>
 <label>Piece<select id="postcard-piece" style="display:block;max-width:100%;min-height:44px;font:inherit;margin-block:6px 14px"></select></label>
 <label>Your note<textarea id="postcard-note" rows="3" style="display:block;width:100%;font:inherit;margin-top:6px" autocomplete="off"></textarea></label>
 <p class="small" role="status"></p>
 <button type="button">Download postcard draft</button>
 <p>In the guestbook, choose <strong>Keep editing on another device</strong> and open your file. You can add a photo and save the finished card without sending it.</p>
 <a href="${destination}" rel="noreferrer">Add a photo in the guestbook</a>`;
    const select = panel.querySelector("select"), note = panel.querySelector("textarea"), save = panel.querySelector("button"), feedback = panel.querySelector("[role=status]");
    for (const title of topics)
        select.add(new Option(title, title));
    const message = () => select.value + " — " + note.value.trim();
    function update() {
        const remaining = 160 - message().length;
        feedback.textContent =
            remaining < 0
                ? "Shorten your note by " + -remaining + " characters."
                : remaining + " characters left on the postcard.";
        save.disabled = !note.value.trim() || remaining < 0;
    }
    select.onchange = note.oninput = update;
    let downloaded = "";
    window.addEventListener("beforeunload", (event) => {
        if (note.value.trim() && message() !== downloaded) {
            event.preventDefault();
            event.returnValue = "";
        }
    });
    save.onclick = () => {
        update();
        if (save.disabled)
            return;
        const draft = {
            format: "mara.postcard",
            version: 1,
            message: message(),
            alias: "",
            photo: null,
            fill: false,
            position: 50,
        };
        const link = document.createElement("a");
        link.href = URL.createObjectURL(new Blob([JSON.stringify(draft)], { type: "application/json" }));
        link.download = "mara-postcard.json";
        link.click();
        downloaded = message();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
        feedback.textContent =
            "Check your downloads for mara-postcard.json. Nothing was sent.";
    };
    update();
    nav.after(panel);
}
