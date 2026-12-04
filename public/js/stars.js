// Reusable 1-5 clickable star rating control.

const STAR_COUNT = 5;

// Renders 5 interactive star buttons inside `container` and calls `onRate(rating)` on click.
function renderStarRating(container, currentRating, onRate) {
  const activeRating = Number(currentRating) || 0;

  const group = document.createElement('div');
  group.className = 'star-rating';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Rate this film from 1 to 5 stars');

  const buttons = [];

  function paintStars(highlightedCount) {
    buttons.forEach((btn, index) => {
      const value = index + 1;
      const isFilled = value <= highlightedCount;
      btn.textContent = isFilled ? '★' : '☆';
      btn.classList.toggle('is-filled', isFilled);
    });
  }

  for (let value = 1; value <= STAR_COUNT; value += 1) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'star-btn';
    btn.setAttribute(
      'aria-label',
      value === 1 ? '1 star' : `${value} stars`
    );
    btn.setAttribute('aria-pressed', String(value === activeRating));

    btn.addEventListener('mouseenter', () => paintStars(value));
    btn.addEventListener('mouseleave', () => paintStars(activeRating));
    btn.addEventListener('click', () => onRate(value));

    buttons.push(btn);
    group.appendChild(btn);
  }

  paintStars(activeRating);

  const errorEl = document.createElement('p');
  errorEl.className = 'error';
  errorEl.id = 'rating-error';
  errorEl.setAttribute('role', 'alert'); // screen readers read the error as soon as it appears

  container.replaceChildren(group, errorEl);
}