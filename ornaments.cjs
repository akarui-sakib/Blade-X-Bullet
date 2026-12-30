// Scalable lacquer, wood, stamped fittings and braided bindings
module.exports = () => {
  let seed = 379
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
  const grad = (id, colors) =>
    '<linearGradient id="' +
    id +
    '" x2="0" y2="1">' +
    colors
      .map(
        (v, i) =>
          '<stop offset="' +
          i / (colors.length - 1) +
          '" stop-color="#' +
          v +
          '"/>',
      )
      .join('') +
    '</linearGradient>'
  const defs =
    grad('gold', ['fff2bd', 'a67039', 'efcb80', '755031', 'f6d78f']) +
    grad('cord', ['490a09', 'b53c2c', '71201c', '360809']) +
    grad('ebony', ['513829', '1b1310', '281d18', '130f0e', '38251b']) +
    grad('ivory', ['c49759', 'f9e7bf', 'fff7de', 'faebca', 'cb9459']) +
    grad('red', ['ffe7a7', '912217', 'a11f12', '710e08', '3d0808', 'e4ae65']) +
    grad('flag', ['a06b41', '613322', '392118', '583420'])
  const svg = (w, h, s) =>
    'url("data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
        w +
        ' ' +
        h +
        '" preserveAspectRatio="none"><defs>' +
        defs +
        '</defs>' +
        s +
        '</svg>',
    ) +
    '")'
  const group = (transform, s) =>
    '<g transform="' + transform + '">' + s + '</g>'
  const path = (d, fill = 'none', stroke = '#210f0b', width = 1) =>
    '<path d="' +
    d +
    '" fill="' +
    fill +
    '" stroke="' +
    stroke +
    '" stroke-width="' +
    width +
    '"/>'
  const metal =
    path('M1 30V6Q1 1 6 1H31L24 9H18L9 18V23Z', 'url(#gold)') +
    '<circle cx="8" cy="8" r="3" fill="#372217"/><circle cx="7" cy="7" r="1.5" fill="#f6d690"/>'
  const rope = group(
    'rotate(-9 20 40)',
    rep(4, (i) =>
      path(
        'M' + (5 + 6 * i) + ' 0q-3 17 3 42l-4 44h8l4-44q-7-21-3-42Z',
        '#8f2921',
        '#2d0806',
        2,
      ),
    ) +
      rep(12, (i) => path('M7 ' + i * 7 + 'l21 4', 'none', '#d87954', 0.7)) +
      group(
        'rotate(-12 20 40)',
        path('M4 36h30v13H4z', 'url(#cord)', '#2d0806', 2) +
          path('M5 41h28', 'none', '#fc9067'),
      ),
  )
  function panel(w, h, type) {
    let flag = type === 'flag',
      red = type === 'red'
    let art = path(
      flag
        ? 'M2 2H' + (w - 3) + 'l-16 20 9 3-14 16H2Z'
        : 'M6 2H' +
            (w - 6) +
            'q4 0 4 5V' +
            (h - 7) +
            'q0 5-4 5H6q-4 0-4-5V7Q2 2 6 2Z',
      'url(#' + type + ')',
      '#190d09',
      4,
    )
    art +=
      '<g opacity=".18">' +
      rep(78, (i) => {
        let x = 8 + rnd() * (w - 39),
          y = 4 + rnd() * (h - 8),
          l = rnd() * (w - 30 - x)
        return path(
          'M' +
            x +
            ' ' +
            y +
            'q' +
            l / 2 +
            ' ' +
            (rnd() * 6 - 3) +
            ' ' +
            l +
            ' 0',
          'none',
          i % 3 ? '#180b06' : '#ffda8c',
          rnd() * 1.3,
        )
      }) +
      '</g>'
    if (flag)
      return svg(
        w,
        h,
        art +
          path(
            'M4 4H' + (w - 10) + 'l-13 17M4 39h' + (w - 33),
            'none',
            '#dba763',
          ),
      )
    art += path(
      'M19 7H' +
        (w - 19) +
        'l12 12V' +
        (h - 19) +
        'l-12 12H19L7 ' +
        (h - 19) +
        'V19Z',
      'none',
      type === 'ivory' ? '#794627' : '#b68955',
      1.5,
    )
    if (red) {
      art +=
        '<g opacity=".58">' +
        rep(4, (i) =>
          group(
            'translate(' + (350 + i * 39) + ' ' + (71 - i * 12) + ')',
            path(
              'M-100 9C-32 12 -66 -11 0 0s54-28 23-14S77 9 85-14Q111-16 99-29',
              'none',
              '#ffc272',
              1.2,
            ),
          ),
        ) +
        '</g>'
      for (let i of [0, 1])
        art += group(
          i ? 'translate(' + w + ' 0) scale(-1 1)' : '',
          path(
            'M34 1H10Q-8 43 10 85H34L26 74Q6 69 20 59V27Q7 16 25 13Z',
            'url(#gold)',
            '#250e08',
            2,
          ) + group('translate(30 0)', rope),
        )
    } else
      for (let i of [0, 1])
        for (let j of [0, 1])
          art += group(
            'translate(' +
              i * w +
              ' ' +
              j * h +
              ') scale(' +
              (1 - 2 * i) +
              ' ' +
              (1 - 2 * j) +
              ')',
            metal,
          )
    return svg(w, h, art)
  }
  let knot = path(
    'M24 36l-13 38 11 3 4-40 3 43 11-3-12-43Z',
    'url(#cord)',
    '#230707',
    2,
  )
  for (let a of [-90, 0, 90])
    knot += group(
      'rotate(' + a + ' 26 32)',
      path('M26 33C-1 -4 49 -4 26 33Z', 'none', '#280907', 7) +
        path('M26 33C-1 -4 49 -4 26 33Z', 'none', '#ad4633', 3),
    )
  const sword =
    path('M4 39L35 8L44 3L39 12L8 43Z', '#fff0d6', '#190c09', 2) +
    path('M6 24L22 40', 'none', '#160e09', 6) +
    path('M6 24L22 40', 'none', '#efbf7b', 2)
  return (
    ':root{' +
    Object.entries({
      flag: panel(250, 43, 'flag'),
      wood: panel(212, 76, 'ebony'),
      paper: panel(212, 76, 'ivory'),
      widewood: panel(318, 76, 'ebony'),
      widepaper: panel(318, 76, 'ivory'),
      bar: panel(690, 62, 'ebony'),
      lacquer: panel(680, 86, 'red'),
      knot: svg(
        52,
        84,
        knot + '<circle cx="26" cy="32" r="6" fill="#78201e" stroke="#200"/>',
      ),
      swords: svg(48, 48, sword + group('translate(48 0) scale(-1 1)', sword)),
      crest: svg(
        48,
        48,
        '<circle cx="24" cy="24" r="22" fill="#311711" stroke="#eecc8c" stroke-width="3"/>' +
          rep(6, (i) =>
            group(
              'rotate(' + 60 * i + ' 24 24)',
              path('M24 23Q10 6 24 7Q37 6 24 23Z', '#e7bd7b'),
            ),
          ),
      ),
    })
      .map(([k, v]) => '--' + k + ':' + v + ';')
      .join('') +
    '}'
  )
}
