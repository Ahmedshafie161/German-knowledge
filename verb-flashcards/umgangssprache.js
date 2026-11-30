window.wortRegisterCard = function (card) {
  const glossary = window.WORT_REGISTER;
  const [alternatives, own] = glossary?.[card.id] || [[], []];
  const details = document.createElement('details');
  details.className = 'wort-register';
  details.style.cssText = 'text-align:left;margin:12px 0;padding:9px 11px;border:1px solid #dce5df;border-radius:10px';
  const summary = document.createElement('summary');
  summary.textContent = 'Umgangssprache';
  if (alternatives.length) summary.textContent += ' · ' + new Set(alternatives.map(([term]) => term)).size;
  details.append(summary);

  function source(word) {
    const link = document.createElement('a');
    link.href = 'https://de.wiktionary.org/wiki/' + encodeURIComponent(word.replaceAll(' ', '_')) + '#Deutsch';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Wiktionary ↗';
    return link;
  }

  details.addEventListener('toggle', () => {
    if (!details.open || details.children.length > 1) return;
    const content = document.createElement('div');
    content.lang = 'de';
    if (alternatives.length || own.length) {
      const note = document.createElement('small');
      note.textContent = 'Die Angaben gelten für die jeweils genannte Wörterbuchbedeutung.';
      content.append(note);
      const list = document.createElement('ul');
      const items = [
        ...own.map(([word, gloss, labels]) => [word, gloss, labels, word, true]),
        ...alternatives
      ];
      for (const [term, gloss, labels, entry, isOwn] of items) {
        const row = document.createElement('li');
        const title = document.createElement('strong');
        title.textContent = term;
        const description = (isOwn ? 'Hier ist das Lernwort selbst so markiert. ' : '')
          + labels.join(', ') + (gloss ? ' · ' + gloss : '');
        row.append(title, ' (' + description + ') ', source(entry));
        list.append(row);
      }
      content.append(list);
      const credit = document.createElement('small');
      const license = document.createElement('a');
      license.href = 'https://creativecommons.org/licenses/by-sa/4.0/';
      license.textContent = 'CC BY-SA 4.0';
      credit.append('Wiktionary-Autorinnen und -Autoren · Auszug über Wiktextract · ', license);
      content.append(credit);
    } else {
      const note = document.createElement('p');
      note.textContent = glossary
        ? 'In den ausgewerteten Wörterbuchdaten ist keine umgangssprachliche Variante belegt.'
        : 'Die Wörterbuchdaten konnten nicht geladen werden.';
      content.append(note, source(card.kind === 'noun' ? card.word.replace(/^(der|die|das) /, '') : card.word.replace(/^sich /, '')));
    }
    details.append(content);
  });
  return details;
};
