/* Both the on-screen collection and exported cards use these original mint designs. */
(() => {
  'use strict';
  const directory = new URL('../achievements/', document.currentScript.src);
  const topics = new Set(['fruits', 'animals', 'family-home', 'school', 'food', 'professions', 'places', 'time-days', 'seasons-days', 'numbers']);
  const games = new Set(['memory', 'word', 'letter', 'sound', 'guardian', 'catch', 'master']);
  const tiers = new Set(['locked', 'bronze', 'silver', 'gold']);

  function url(topic, game, tier = 'locked') {
    if (!topics.has(topic) || !games.has(game)) return '';
    const rank = String(tier).toLowerCase();
    const material = game === 'master'
      ? (rank === 'unlocked' || rank === 'gold' ? 'unlocked' : 'locked')
      : (tiers.has(rank) ? rank : 'locked');
    return new URL(topic + '/' + (game==='master' && topic!=='seasons-days'?'plain-':'') + game + '-' + material + '.webp', directory).href;
  }

  function galacticUrl(unlocked = false) {
    return new URL('galactic-master/' + (unlocked ? 'unlocked' : 'locked') + '.webp', directory).href;
  }

  window.MufroBadgeArt = Object.freeze({ url, galacticUrl });
})();
