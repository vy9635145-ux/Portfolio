VARSHA YADAV — PORTFOLIO (black + blue)

Open index.html in a browser (internet is used for Google Fonts and GSAP).

FILES
  index.html   page content
  style.css    all styling (tokens at the top)
  script.js    animations, sliders, form
  perspective-grid.js  scrolling perspective grid on the floor at the bottom of the first page (settings in CONFIG at the top)
  profilecard.js  Profile Card (tilting photo card, no light effects) for the About section (settings in CONFIG at the top)
  scrollstack.js  Scroll Stack for "Projects I’ve built": cards stack as you scroll (settings in CONFIG at the top)
  siderays.js  light-rays effect on the first page (settings in CONFIG at the top)
  images/      varsha.webp (hero), about.jpg
  certificates/  one image per certificate

RESUME
  assets/Varsha-Yadav-Resume.pdf   (the "Download resume" button; replace with your own anytime)

HOW TO
  Add a project:      copy a whole <article class="ps-slide"> in index.html
  Add a certificate:  copy a <li> in #certData (index.html), put the image in certificates/
  Hero walk speed:    WALK_SECONDS at the top of "Hero intro" in script.js

NEW STYLES
  circular-carousel.css  -> Certificates section (3D circular carousel). Certificate list is the <ol id="certData"> in index.html;
                            to add one, copy a whole <li> and put the image in certificates/.
