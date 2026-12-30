# Verbum — Roman Catholic Bible Reels

**Verbum** (*"The Word"*) is a mobile-first Progressive Web App (PWA) for scrolling through uplifting, inspirational, and kind Roman Catholic Bible passages in an Instagram Reels–style vertical feed.

## Highlights

- **Complete 73-Book Roman Catholic Canon (Offline-Ready):**
  - **WEB-CE** (World English Bible Catholic Edition — default)
  - **DRB** (Douay-Rheims, Challoner revision)
  - **CPDV** (Catholic Public Domain Version)
  - Includes all 7 Deuterocanonical books (*Tobit, Judith, Wisdom, Sirach, Baruch, 1 & 2 Maccabees*) plus Greek Esther & Daniel, with automatic Hebrew ↔ Vulgate Psalm numbering alignment.
- **Layered Cinematic Motion & 3 Visual Themes:**
  - Switch anytime between **Classical Art**, **Dark Contemplative**, and **Warm Parchment**.
  - Hybrid visual library pairing curated CC0 museum sacred paintings (Cleveland Museum of Art Open Access + Baroque Nativity) with Ken Burns drift, volumetric canvas dust motes, and silent looping H.264 ambient video clips.
  - Press-and-hold **Clean View** hides UI chrome and pauses motion; also includes an explicit Pause/Resume motion toggle and full `prefers-reduced-motion` support.
- **Scripture Context & Catholic Tradition:**
  - Bottom 1-line Saint / CCC teaser pill opens the slide-up **Context Sheet** featuring the **Full Chapter** (auto-scrolled to the highlighted passage), **Catechism of the Catholic Church (CCC)** cross-references with links to `vatican.va`, and public-domain **Saint & Church Father quotes**.
- **Today's Mass Readings (Philippines CBCP Default):**
  - Built-in perpetual Roman Catholic liturgical calendar defaulting to the **Philippines (CBCP)** (including Santo Niño, St. Lorenzo Ruiz, St. Pedro Calungsod, Our Lady of Peñafrancia, and Simbang Gabi), with Settings switchers for **General Roman** and **United States (USCCB)**.
  - Browse in **Full Missal View** or tap **Swipe Today's Readings as Reels**.
- **9:16 Shareable Story Cards & Open Graph Deep Links:**
  - Export any verse as a high-resolution `1080×1920` PNG card styled in Classical Art, Contemplative, or Parchment themes, or share its `/v/[slug]` link with a dynamic SSR Open Graph preview card.
- **Local-First Devotional Library:**
  - Double-tap to Amen/Like, organize favorites into custom **Collections**, and browse/search all 73 books offline without any required sign-in.

## Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run start
```
