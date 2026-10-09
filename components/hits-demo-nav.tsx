const showroomUrl =
  "https://handsinthesmoke.com/showroom?demo=iron_district&utm_source=iron_district&utm_medium=demo_navigation&utm_campaign=interactive_demos&utm_content=return_showroom#interactive-demos";

const contactUrl =
  "https://handsinthesmoke.com/contact?intent=website&path=direct&source=showroom&demo=iron_district&return=https%3A%2F%2Firon-district.handsinthesmoke.com";

/**
 * Keeps this fictional demonstration connected to its builder without
 * competing with IRON DISTRICT's own gym-specific calls to action.
 */
export function HitsDemoNav() {
  return (
    <aside className="hits-demo-nav" aria-label="Hands in the Smoke demonstration navigation">
      <p className="hits-demo-nav__identity">
        <strong>HITS</strong>
        <span>Built by Hands in the Smoke · Fictional demonstration</span>
      </p>
      <nav aria-label="Hands in the Smoke links">
        <a href={showroomUrl}>Return to HITS Showroom</a>
        <a href={contactUrl}>Contact the Builder</a>
      </nav>
    </aside>
  );
}
