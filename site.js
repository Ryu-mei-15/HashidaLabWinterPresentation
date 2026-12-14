const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const revealItems = document.querySelectorAll('.reveal');

if (reduceMotion || !('IntersectionObserver' in window)) {
  revealItems.forEach((item) => item.classList.add('is-visible'));
} else {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  revealItems.forEach((item) => observer.observe(item));
}

const menuButton = document.querySelector('.menu-button');
const siteMenu = document.querySelector('#site-menu');

if (menuButton && siteMenu) {
  const setMenu = (open) => {
    menuButton.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
    const label = menuButton.querySelector('.sr-only');
    if (label) label.textContent = open ? 'メニューを閉じる' : 'メニューを開く';
  };

  menuButton.addEventListener('click', () => {
    setMenu(menuButton.getAttribute('aria-expanded') !== 'true');
  });

  siteMenu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenu(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setMenu(false);
  });
}

const exhibitPreview = document.querySelector('[data-exhibit-preview]');
if (exhibitPreview) {
  const items = Array.from(exhibitPreview.children);
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
  }
  exhibitPreview.replaceChildren(...items);
}

const instagramPosts = document.querySelector('#instagram-posts');
if (instagramPosts) {
  fetch('./instagram-posts.json', { cache: 'no-cache' })
    .then((response) => {
      if (!response.ok) throw new Error('Instagram feed unavailable');
      return response.json();
    })
    .then(({ posts }) => {
      if (!Array.isArray(posts) || posts.length === 0) return;
      const cards = posts.slice(0, 2).map((post) => {
        const url = new URL(post.url);
        if (!['instagram.com', 'www.instagram.com'].includes(url.hostname)) return null;
        if (typeof post.image !== 'string' || !post.image.startsWith('./assets/')) return null;

        const card = document.createElement('a');
        card.className = 'instagram-post';
        card.href = url.href;
        card.target = '_blank';
        card.rel = 'noopener noreferrer';

        const image = document.createElement('img');
        image.src = post.image;
        image.alt = post.alt || '橋田ゼミのInstagram投稿';
        image.width = 640;
        image.height = 640;
        image.loading = 'lazy';
        card.append(image);

        if (post.caption) {
          const caption = document.createElement('p');
          caption.textContent = post.caption;
          card.append(caption);
        }

        const label = document.createElement('span');
        label.textContent = '投稿をInstagramで見る（外部サイト）';
        card.append(label);
        return card;
      }).filter(Boolean);
      if (cards.length > 0) instagramPosts.replaceChildren(...cards);
    })
    .catch(() => {});
}
