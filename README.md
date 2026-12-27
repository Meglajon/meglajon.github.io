# meglajon.github.io

My home page: one place with links to all my games, apps and tools.

Once this repository is public it's live at **https://meglajon.github.io/**.

## Adding or changing a project

Everything is in `index.html`. Near the top of the `<script>` part there's a list called
`SECTIONS`: copy one of the project blocks, change the name, words and links, and save.

* `repo` is the project's repository name, for its "Code" button.
* `links` are the buttons; the first one is the big orange one.
* `image` is a picture in the `images` folder, 800 × 450 pixels. Leave it out and the card
  shows the first letter of the name instead.

Living Room Grand Prix, Crumbs & Chrome, Clodhopper and The Last Sprout are kept inside this
repository, in the `living-room-grand-prix`, `crumbs-and-chrome`, `clodhopper` and `the-last-sprout`
folders, so they have no `repo` line. Each has its own README explaining
how the code is laid out.

New projects with a GitHub Pages site turn up on their own under **More** until you add
them to the list, so nothing gets missed.

The QR code at the top (`images/qr.svg`) opens https://meglajon.github.io/. Tap it to make it
big enough to scan across a table. It never needs changing unless the address does.

## Making it live

Do this in a web browser (Edge or Chrome) on github.com. GitHub Desktop can't change it.

1. Go to https://github.com/Meglajon/meglajon.github.io (signed in).
2. Click **⚙ Settings** in the row of tabs under the repository name. If the window is
   narrow and there's no Settings tab, click **···** at the end of the tabs, then
   **Settings**.
3. Scroll right to the bottom of that page to the red **Danger Zone** box. Next to
   "Change repository visibility", click **Change visibility**, then choose **Public**.
4. Confirm the repository name, click **I have read and understand these effects**,
   then **Make this repository public**.
5. In the left-hand list (under "Code, planning, and automation"), click **Pages**. Under
   "Build and deployment", set **Source** to *Deploy from a branch*, pick **main** and
   **/ (root)**, then click **Save**.

After a minute or two the page is at https://meglajon.github.io/.
