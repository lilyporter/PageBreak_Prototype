# PageBreak · Group 24 high-fidelity prototype

Open `index.html` in a current browser. If you downloaded the ZIP, extract it first and keep the files together. The standalone HTML edition includes the same app in a single file. Bootstrap CSS is bundled, so neither edition needs an install or an internet connection.

On a computer, the app appears inside a phone frame. On a phone, it fills the screen and uses the same bottom navigation.

For an HTTP copy, run `python3 -m http.server 8000` in this folder and open `http://localhost:8000`. This is useful if your browser blocks local storage for files opened directly. For phone testing, open the same files from a static host in your mobile browser.

## Try the main flows

1. **Add a book.** Select **Add book**, search for Pride and Prejudice, and add it. Open **Bookshelf** and select **To-read** to find it.
2. **Record a reading session.** From Home, select **Start reading session** for Jane Eyre. Select a time or page goal. Start, pause, resume, and finish the session. In **Log your progress**, enter page 275, then save. The recap will show your time, pages, progress change, and streak. Back on the shelf, Jane Eyre’s spine will be darker. Reload to check the saved progress.
3. **Log later and review insights.** Finish another session and choose **Skip for now**. Open **Insights**, find the pending session, and select **Log progress**. You can also update progress directly from a book’s detail screen.

## Implementation

`catalog.js` contains the demo books. `app.js` stores shelf positions, active sessions, and session history as JSON in browser localStorage. Each browser starts with sample books and sessions, and maintains its own copy after the first change. For example, logging page 275 for Jane Eyre writes `"jane": 275` into the saved shelf. The app divides that value by the book’s 532 pages and rounds it to 52%. It uses that percentage for both the visible label and the spine shade. On reload, the app reads the saved JSON using the key `pagebreak-reading-journal-v1`. Opening from another browser or origin starts a separate copy.

Focus mode hides the app’s navigation during reading. Device notifications are controlled by the operating system.

## Changes from the low-fidelity prototype

| Peer feedback | Change in PageBreak |
| --- | --- |
| Readers struggled to see or record progress. | Added page and percentage entry, exact progress in book details, and spines that darken as completion increases. |
| Readers could not tell whether the shelf held more than five books. | Added a scrollable home shelf, a visible book count, and a full shelf with Currently reading, To-read, and Finished filters. |
| Readers wanted feedback at the end of a session. | Added a recap with time, pages, percentage-point change, streak, and halfway or completion milestones. Skipped logs remain available in Insights. |
| Readers suggested goals based on reading speed. | Added time and page goals with estimates based on logged reading pace. |
| One reader suggested quizzes and points. | The prototype uses streaks and reading milestones. Quizzes would require book-specific question content and further evaluation of whether they encourage reading. |
