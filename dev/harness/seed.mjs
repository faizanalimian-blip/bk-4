// Demo data for the preview harness (in-memory only; nothing here touches the live site).
// Images: the prototype's pattern previews (square-ish) + generated placeholders in mixed shapes.
const P = f => '/__proto/img/patterns/' + f + '.webp';
const ph = (seed, w, h) => '/__ph/' + seed + '/' + w + '/' + h;
const VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';

export function seed(db) {
    for (const k of Object.keys(db)) delete db[k];
    const d = (y, m) => new Date(Date.UTC(y, m - 1, 1));
    const NOTE = 'internal note (must never reach a buyer)';

    db.LicensingCollections = [
        { _id: 'c1', title: 'Velvet Hour', collectionSku: 'BK0701C1', mainImage: ph('mood-velvet', 1600, 1000), story: '<p>Evening-weight florals, paisley and painted animal marks on deep grounds. A womenswear story for fluid viscose, silk and jersey.</p><p>Painted in layered gouache, then rebuilt as seamless repeats.</p>', collectionSize: 'Full', artworkFormat: 'Raster', collectionImages: [ph('c1-a', 1200, 800), ph('c1-b', 800, 1200), ph('c1-c', 1000, 1000), VIDEO], year: d(2026, 9), category: 'Fashion', season: 'A/W28', designTrend: 'Romantic evening', visible: true, internalNotes: NOTE },
        { _id: 'c2', title: 'Little Wanderers', collectionSku: 'BK0702C1', mainImage: ph('mood-wanderers', 1600, 1000), story: '<p>Meadow flowers, rock-pool finds, folk tulips and a family of wrens. Cheerful, easy-to-print designs made for kids wear and nightwear.</p>', collectionSize: 'Midi', artworkFormat: 'Vector', collectionImages: [ph('c2-a', 1000, 1000), ph('c2-b', 1200, 800)], year: d(2026, 8), category: 'Fashion', season: 'S/S28', designTrend: 'Nautical', visible: true, internalNotes: NOTE },
        { _id: 'c3', title: 'Quiet House', collectionSku: 'BK0703C1', mainImage: ph('mood-house', 1600, 1000), story: '<p>Cobalt florals, herbarium leaves, painted tiles and pressed flowers. A calm, collected home and table story with stationery coordinates.</p>', collectionSize: 'Full', artworkFormat: 'Raster', collectionImages: [ph('c3-a', 1200, 800)], year: d(2026, 10), category: 'Lifestyle & Home', season: 'S/S28', visible: true, internalNotes: NOTE },
        { _id: 'c4', title: 'Hidden Collection (never shown)', collectionSku: 'BK0704C1', mainImage: ph('mood-hidden', 1600, 1000), category: 'Fashion', season: 'A/W29', designTrend: 'Secret', visible: false, internalNotes: NOTE }
    ];

    const art = (o) => ({
        artworkType: 'Seamless pattern', artworkFormat: 'Raster', trendingColors: [], useTags: [], visible: true, isHero: false, internalNotes: NOTE,
        description: '<p>Painted in layered gouache and rebuilt as a seamless repeat.</p>',
        previews: [P(o.file), ph(o.file + '-pv2', 1200, 800), ph(o.file + '-pv3', 800, 1200)],
        mockups: [ph(o.file + '-mk1', 1400, 900), ph(o.file + '-mk2', 800, 1100)],
        studio: [ph(o.file + '-st1', 1200, 900)],
        thumbnail: P(o.file), ...o
    });
    db.LicensingArtworks = [
        art({ _id: 'a1', file: 'midnight-peony', title: 'Midnight Peony', artworkSku: 'BK0701P1', collection: 'c1', mainColor: 'Navy', trendingColors: ['Smoky amethyst', 'Midnight navy'], useTags: ['Womenswear', 'Nightwear'], isHero: true, mockups: [ph('p1-mk1', 1400, 900), ph('p1-mk2', 800, 1100), VIDEO] }),
        art({ _id: 'a2', file: 'silk-road-paisley', title: 'Silk Road Paisley', artworkSku: 'BK0701P2', collection: 'c1', mainColor: 'Madder red', trendingColors: ['Madder red', 'Saffron'], useTags: ['Womenswear', 'Scarves'] }),
        art({ _id: 'a3', file: 'painted-leopard', title: 'Painted Leopard', artworkSku: 'BK0701P3', collection: 'c1', mainColor: 'Camel', trendingColors: ['Camel'], useTags: ['Womenswear', 'Active wear'] }),
        art({ _id: 'a4', file: 'indigo-shibori', title: 'Indigo Shibori', artworkSku: 'BK0701P4', collection: 'c1', mainColor: 'Indigo', trendingColors: ['Midnight navy'], useTags: ['Womenswear', 'Bedding'] }),
        art({ _id: 'a5', file: 'wild-meadow-ditsy', title: 'Wild Meadow Ditsy', artworkSku: 'BK0702P1', collection: 'c2', mainColor: 'Sage', trendingColors: ['Sage green'], useTags: ['Kids wear', 'Nightwear'], artworkType: 'Seamless pattern', artworkFormat: 'Vector', isHero: true }),
        art({ _id: 'a6', file: 'tidepool-shells', title: 'Tidepool Shells', artworkSku: 'BK0702P2', collection: 'c2', mainColor: 'Teal', trendingColors: ['Sea glass'], useTags: ['Kids wear', 'Swimwear'], artworkFormat: 'Vector' }),
        art({ _id: 'a7', file: 'folk-tulips', title: 'Folk Tulips', artworkSku: 'BK0702P3', collection: 'c2', mainColor: 'Red', trendingColors: ['Madder red'], useTags: ['Kids wear', 'Scarves'], artworkFormat: 'Vector' }),
        art({ _id: 'a8', file: 'willow-and-wren', title: 'Willow and Wren', artworkSku: 'BK0702P4', collection: 'c2', mainColor: 'Cream', trendingColors: ['Sage green'], useTags: ['Kids wear'], artworkType: 'Illustration', artworkFormat: 'Vector' }),
        art({ _id: 'a9', file: 'delft-garden', title: 'Delft Garden', artworkSku: 'BK0703P1', collection: 'c3', mainColor: 'Cobalt', trendingColors: ['Cobalt blue', 'Smoky amethyst'], useTags: ['Wallpaper', 'Tableware'], isHero: true }),
        art({ _id: 'a10', file: 'pressed-wildflowers', title: 'Pressed Wildflowers', artworkSku: 'BK0703P2', collection: 'c3', mainColor: 'Sage', trendingColors: ['Sage green'], useTags: ['Stationery', 'Wallpaper'], artworkType: 'Illustration' }),
        art({ _id: 'a11', file: 'terracotta-tiles', title: 'Terracotta Tiles', artworkSku: 'BK0703P3', collection: 'c3', mainColor: 'Terracotta', trendingColors: ['Terracotta'], useTags: ['Tableware', 'Scarves'] }),
        art({ _id: 'a12', file: 'tea-party-florals', title: 'Tea Party Florals (hidden)', artworkSku: 'BK0703P4', collection: 'c3', mainColor: 'Pink', trendingColors: ['Only-hidden-colour'], useTags: ['Gift wrap'], visible: false }),
        art({ _id: 'a13', file: 'seaside-stripes', title: 'Artwork in hidden collection', artworkSku: 'BK0704P1', collection: 'c4', mainColor: 'Blue', trendingColors: ['Secret colour'] })
    ];

    const t = (days) => new Date(Date.now() - days * 86400000);
    db.MemberAccess = [
        { _id: 'r1', title: 'ines.novak@atelier.example', memberId: 'm-ines', name: 'Ines Novak', company: 'Atelier Nord', website: 'https://atelier.example', message: 'Looking at A/W28 womenswear florals for a capsule.', status: 'requested', joinedAt: t(3), requestedAt: t(2) },
        { _id: 'r2', title: 'tomas.k@homeco.example', memberId: 'm-tomas', name: 'Tomas Kral', company: 'HomeCo', website: 'https://homeco.example', message: 'Wallpaper and tableware directions for S/S28.', status: 'requested', joinedAt: t(1), requestedAt: t(0.5) },
        { _id: 'r3', title: 'new.member@mail.example', memberId: 'm-new', name: 'New Member', status: 'member', joinedAt: t(0.2) },
        { _id: 'r4', title: 'sam.lee@brand.example', memberId: 'm-sam', name: 'Sam Lee', company: 'Brand & Co', website: 'https://brand.example', status: 'approved', joinedAt: t(30), requestedAt: t(29), approvedAt: t(28) },
        { _id: 'r5', title: 'spam@spam.example', memberId: 'm-spam', name: 'Spammer', company: 'n/a', status: 'rejected', joinedAt: t(10), requestedAt: t(9) }
    ];
    // the extra details the request form now collects, and the consent date
    Object.assign(db.MemberAccess[0], { position: 'Head of Design', contactEmail: 'licensing@atelier.example', consentAt: t(3) });
    Object.assign(db.MemberAccess[1], { position: 'Buyer', consentAt: t(1) });
    Object.assign(db.MemberAccess[4], { rejectReason: 'Not a licensing business.' });
    // the CMS stamps every item with its created / updated time
    [db.LicensingCollections, db.LicensingArtworks].forEach(tbl => (tbl || []).forEach((r, i) => { r._createdDate = t(40 - i); r._updatedDate = t(2 + (i % 3)); }));
    db.PortfolioEnquiries = [];
}
