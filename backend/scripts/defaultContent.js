// Starting content for the website. After seeding, everything here is edited from the admin portal.
// `img(n)` returns the image object for seed/images/se-NN.jpg.

let n = 0;
const id = (p = 'x') => `${p}${(++n).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const IMAGES = [
  ['Polycarbonate dome on a rooftop', 'Rooftop dome'],
  ['Geometric steel skylight seen from below', 'Atrium skylight'],
  ['Curved polycarbonate entrance canopy over a driveway', 'Entrance canopy'],
  ['White polycarbonate barrel-vault enclosure', 'Barrel vault enclosure'],
  ['Polycarbonate enclosure around a rooftop swimming pool', 'Pool enclosure'],
  ['Interior of a vaulted polycarbonate room', 'Vaulted interior'],
  ['Terrace walkway canopy with wash basins', 'Terrace canopy'],
  ['Terrace wash area under a polycarbonate canopy', 'Terrace wash area'],
  ['Long terrace corridor under a curved canopy', 'Terrace corridor'],
  ['Building with roof structure under construction', 'Roof works in progress'],
  ['Pyramid steel roof frame being fabricated on site', 'Pyramid roof frame'],
  ['Polycarbonate skylight roof on steel trusses', 'Truss skylight roof'],
  ['Close-up of a glazed polycarbonate dome', 'Dome glazing detail'],
  ['Pre-engineered steel building frame at sunset', 'PEB frame'],
  ['Octagonal skylight seen from below', 'Octagonal skylight'],
  ['Crane working on a cable-stayed bridge', 'Bridge works'],
  ['Industrial metal roof with turbo ventilators and skylight strips', 'Industrial roofing'],
  ['Commercial building with glass and cladding facade', 'Facade & cladding'],
  ['Rooftop steel pergola framework', 'Rooftop pergola frame'],
  ['White steel canopy frame on an open site', 'Carport canopy frame'],
  ['Polycarbonate dome on a city rooftop', 'City rooftop dome'],
  ['Long covered walkway shed', 'Covered walkway'],
  ['Polycarbonate sheets installed over a garden courtyard', 'Courtyard roof'],
  ['Dome skylight over a multi-storey atrium', 'Atrium dome'],
  ['Heritage-style building with green polycarbonate canopy', 'Heritage canopy'],
  ['Polycarbonate walkway tunnel', 'Walkway tunnel'],
  ['Skylight roof on steel frame seen from below', 'Skylight frame'],
  ['Steel space-frame roof truss', 'Space frame'],
  ['Large polycarbonate roof installation', 'Large-span roofing'],
  ['Entrance canopy frame on white columns', 'Column canopy'],
  ['Wide view of a column-supported canopy frame', 'Column canopy (wide)'],
  ['Arched steel structures on a landscaped site', 'Arched structures'],
  ['Narrow polycarbonate covered passage', 'Covered passage'],
  ['Small polycarbonate greenhouse room', 'Greenhouse'],
];

export function buildContent(img) {
  const global = {
    siteName: 'Sharma Engineering',
    brand: '<b>Sharma</b> Engineering',
    logo: { src: '', alt: 'Sharma Engineering' },
    theme: {
      primary: '#E8590C',
      dark: '#121417',
      light: '#F5F2EC',
      ink: '#16181B',
      muted: '#6B6E73',
      paper: '#FFFFFF',
      headingFont: 'Inter Tight',
      bodyFont: 'Inter',
      radius: 14,
    },
    announcement: {
      show: true,
      tag: 'FREE SITE SURVEY',
      title: 'Planning a dome, skylight or canopy?',
      text: 'Our engineers visit your site, take measurements and share a design + quote.',
      cta: { label: 'Book a survey →', href: '/#contact' },
    },
    nav: {
      links: [
        { id: id('l'), label: 'Home', href: '/' },
        { id: id('l'), label: 'Services', href: '/#services' },
        { id: id('l'), label: 'Applications', href: '/#applications' },
        { id: id('l'), label: 'Projects', href: '/projects' },
        { id: id('l'), label: 'Gallery', href: '/projects#gallery' },
        { id: id('l'), label: 'Contact', href: '/#contact' },
      ],
      cta: { label: 'Get a quote', href: '/#contact' },
    },
    contact: {
      phone: '+91 98765 43210',
      email: 'info@sharmaengineering.in',
      address: 'Hyderabad, Telangana, India',
      hours: 'Mon – Sat · 9:30 am – 6:30 pm',
      whatsapp: '919876543210',
    },
    floatingCta: {
      show: true,
      title: 'Have a project in mind?',
      text: 'Engineering response within 48 hours',
      cta: { label: 'Get a quote →', href: '/#contact' },
    },
    footer: {
      about:
        'Sharma Engineering designs, fabricates and installs polycarbonate roofing, domes, skylights, canopies and pre-engineered steel structures — bringing daylight into every space we build.',
      cities: 'Hyderabad · Telangana · Andhra Pradesh · Pan-India projects',
      columns: [
        {
          id: id('c'),
          title: 'Services',
          links: [
            { id: id('l'), label: 'Domes & skylights', href: '/#services' },
            { id: id('l'), label: 'Canopies & car porches', href: '/#services' },
            { id: id('l'), label: 'Walkways & corridors', href: '/#services' },
            { id: id('l'), label: 'PEB & steel structures', href: '/#services' },
            { id: id('l'), label: 'Industrial roofing', href: '/#services' },
          ],
        },
        {
          id: id('c'),
          title: 'Applications',
          links: [
            { id: id('l'), label: 'Atriums', href: '/#applications' },
            { id: id('l'), label: 'Terraces & rooftops', href: '/#applications' },
            { id: id('l'), label: 'Pools & clubhouses', href: '/#applications' },
            { id: id('l'), label: 'Factories & warehouses', href: '/#applications' },
            { id: id('l'), label: 'Greenhouses', href: '/#applications' },
          ],
        },
        {
          id: id('c'),
          title: 'Company',
          links: [
            { id: id('l'), label: 'About us', href: '/#about' },
            { id: id('l'), label: 'Projects', href: '/projects' },
            { id: id('l'), label: 'Gallery', href: '/projects#gallery' },
            { id: id('l'), label: 'Contact', href: '/#contact' },
          ],
        },
      ],
      bottom: '© 2026 Sharma Engineering. All rights reserved.',
    },
  };

  const projects = [
    {
      id: id('p'), image: img(20), fig: 'FIG. 01 · DOME', status: 'COMPLETED',
      category: 'ROOFTOP DOME · HYDERABAD',
      title: 'A daylight dome above the city.',
      text: 'Multi-segment polycarbonate dome on a curved steel ribbed frame, with a crown lantern for ventilation. Designed, fabricated and installed by our team.',
      meta: [
        { id: id('m'), k: 'TYPE', v: 'Polycarbonate dome' },
        { id: id('m'), k: 'FRAME', v: 'Curved MS ribs' },
        { id: id('m'), k: 'STATUS', v: 'Completed' },
      ],
    },
    {
      id: id('p'), image: img(8), fig: 'FIG. 02 · TERRACE', status: 'COMPLETED',
      category: 'COMMERCIAL TERRACE · HYDERABAD',
      title: 'Rooftop corridor canopy.',
      text: 'A continuous curved canopy shading the terrace corridor and wash area — tinted sheets cut glare while keeping the space bright.',
      meta: [
        { id: id('m'), k: 'TYPE', v: 'Curved canopy' },
        { id: id('m'), k: 'SHEET', v: 'Tinted polycarbonate' },
        { id: id('m'), k: 'STATUS', v: 'Completed' },
      ],
    },
    {
      id: id('p'), image: img(30), fig: 'FIG. 03 · ENTRANCE', status: 'IN PROGRESS',
      category: 'INSTITUTIONAL · ENTRANCE PLAZA',
      title: 'Column-supported entrance canopy.',
      text: 'A wide-span steel canopy carried on slender circular columns, creating a shaded arrival plaza for a large campus.',
      meta: [
        { id: id('m'), k: 'TYPE', v: 'Steel canopy' },
        { id: id('m'), k: 'SUPPORT', v: 'Circular columns' },
        { id: id('m'), k: 'STATUS', v: 'Structure complete' },
      ],
    },
  ];

  const moreProjects = [
    {
      id: id('p'), image: img(23), fig: 'FIG. 04 · ATRIUM', status: 'COMPLETED',
      category: 'RESIDENTIAL · ATRIUM',
      title: 'Atrium dome skylight.',
      text: 'A radial-ribbed dome skylight crowning a multi-storey atrium, flooding every floor with soft daylight.',
      meta: [
        { id: id('m'), k: 'TYPE', v: 'Dome skylight' },
        { id: id('m'), k: 'SHAPE', v: 'Octagonal base' },
        { id: id('m'), k: 'STATUS', v: 'Completed' },
      ],
    },
    {
      id: id('p'), image: img(4), fig: 'FIG. 05 · POOL', status: 'COMPLETED',
      category: 'RESIDENTIAL · ROOFTOP POOL',
      title: 'All-weather pool enclosure.',
      text: 'Curved-eave polycarbonate enclosure around a rooftop pool — usable year-round, protected from dust, rain and harsh sun.',
      meta: [
        { id: id('m'), k: 'TYPE', v: 'Pool enclosure' },
        { id: id('m'), k: 'SHEET', v: 'Tinted multiwall' },
        { id: id('m'), k: 'STATUS', v: 'Completed' },
      ],
    },
    {
      id: id('p'), image: img(13), fig: 'FIG. 06 · PEB', status: 'COMPLETED',
      category: 'INDUSTRIAL · PRE-ENGINEERED BUILDING',
      title: 'Pre-engineered steel shed.',
      text: 'Portal-frame PEB structure fabricated in our workshop and erected on site — ready for roofing and cladding.',
      meta: [
        { id: id('m'), k: 'TYPE', v: 'PEB structure' },
        { id: id('m'), k: 'FRAME', v: 'Portal frames' },
        { id: id('m'), k: 'STATUS', v: 'Completed' },
      ],
    },
  ];

  const gallery = IMAGES.map((_, i) => ({ id: id('g'), image: img(i), caption: IMAGES[i][1] }));

  const cta = () => ({
    id: id('s'), type: 'cta', floats: [],
    title: 'Tell us what you need.<br>We engineer the rest.',
    text: 'Share a sketch, a photo of your site or just an idea — we will get back with a design and quote.',
    cta: { label: 'Start a project →', href: '/#contact' },
    secondary: { label: 'Call us', href: 'tel:+919876543210' },
  });

  const home = {
    title: 'Home',
    seo: {
      title: 'Sharma Engineering | Polycarbonate Domes, Skylights, Canopies & PEB Structures',
      description:
        'Sharma Engineering designs, fabricates and installs polycarbonate roofing, domes, skylights, canopies, walkways and pre-engineered steel structures.',
    },
    sections: [
      {
        id: id('s'), type: 'hero', floats: [],
        image: img(1),
        eyebrowLeft: 'SHARMA ENGINEERING · HYDERABAD',
        eyebrowRight: 'POLYCARBONATE ROOFING & STEEL STRUCTURES',
        kicker: 'Design · Fabrication · Installation',
        title: 'Domes. Skylights.<br>Canopies.<br><span class="accent">Engineered to last.</span>',
        text: 'Polycarbonate roofing, domes, skylights, walkways and pre-engineered steel structures — designed, fabricated and installed by one in-house team.',
        cta: { label: 'Get a quote', href: '/#contact' },
        secondary: { label: 'Explore services', href: '/#services' },
        stats: [
          { id: id('h'), k: 'SCOPE', v: 'Design, fabrication & installation' },
          { id: id('h'), k: 'MATERIALS', v: 'Polycarbonate · MS / GI steel · Glass' },
          { id: id('h'), k: 'SUPPORT', v: 'Free site survey & estimate' },
          { id: id('h'), k: 'PROJECTS', v: '<b>500+</b>' },
        ],
      },
      {
        id: id('s'), type: 'intro', anchor: 'about', floats: [],
        label: 'A · About us',
        lead: 'SHARMA ENGINEERING. POLYCARBONATE ROOFING, DOMES, SKYLIGHTS AND STEEL STRUCTURES.',
        text: 'We build the structures that let daylight in — without the leaks, heat or heavy upkeep of conventional roofs. From a single car porch to a large factory shed, every job is measured, engineered and fabricated by our own team, then installed with care.',
        image: img(2),
        caption: 'Curved entrance canopy · driveway',
      },
      {
        id: id('s'), type: 'features', floats: [],
        label: 'B · Why choose us',
        title: 'Four reasons clients keep coming back.',
        text: 'A roof is never a commodity. Every site has a different span, load, wind exposure and use. We engineer for all of them.',
        items: [
          { id: id('f'), num: '01', title: 'Daylight, designed', text: 'Clear, opal and tinted polycarbonate options balance natural light with heat and glare — bright spaces without the greenhouse effect.' },
          { id: id('f'), num: '02', title: 'Built for Indian weather', text: 'UV-protected sheets, corrosion-protected steel and properly detailed joints for monsoon rain, wind and summer heat.' },
          { id: id('f'), num: '03', title: 'One team, start to finish', text: 'Site survey, structural design, fabrication in our own workshop and installation — one point of responsibility.' },
          { id: id('f'), num: '04', title: 'Made to fit', text: 'Domes, vaults, pyramids, cantilevers and free-form canopies — custom shapes, spans, colours and finishes for every project.' },
        ],
      },
      {
        id: id('s'), type: 'services', anchor: 'services', floats: [],
        label: 'C · What we build',
        title: 'The complete envelope.',
        text: 'From domes and skylights to industrial sheds — the full range of light-weight roofing and steel structures.',
        items: [
          { id: id('v'), image: img(12), tag: 'DOMES · SKYLIGHTS', title: 'Domes & Skylights', text: 'Polycarbonate domes, pyramid and octagonal skylights for atriums, lobbies and rooftops.', tags: 'Atrium · Rooftop · Lobby' },
          { id: id('v'), image: img(2), tag: 'CANOPIES', title: 'Canopies & Car Porches', text: 'Curved and cantilever canopies for entrances, drop-offs, driveways and parking.', tags: 'Entrance · Parking' },
          { id: id('v'), image: img(25), tag: 'WALKWAYS', title: 'Walkways & Corridors', text: 'Covered passages and tunnels connecting blocks — bright, dry and ventilated.', tags: 'Campus · Hospital · Office' },
          { id: id('v'), image: img(13), tag: 'PEB · STEEL', title: 'PEB & Steel Structures', text: 'Pre-engineered buildings, sheds, space frames and trusses fabricated in-house.', tags: 'Factory · Warehouse' },
          { id: id('v'), image: img(4), tag: 'ENCLOSURES', title: 'Pool & Terrace Enclosures', text: 'All-weather enclosures for pools, terraces, gyms and rooftop lounges.', tags: 'Residential · Clubhouse' },
          { id: id('v'), image: img(16), tag: 'INDUSTRIAL', title: 'Industrial Roofing', text: 'Metal roofing with skylight strips and turbo ventilators for cooler, brighter plants.', tags: 'Roofing · Ventilation' },
        ],
      },
      {
        id: id('s'), type: 'applications', anchor: 'applications', floats: [],
        label: 'D · Applications',
        title: 'Where our work stands.',
        text: 'From a single residential terrace to large institutional campuses — the same engineering, scaled to fit.',
        items: [
          { id: id('a'), image: img(23), title: 'Atriums & lobbies' },
          { id: id('a'), image: img(6), title: 'Terraces & rooftops' },
          { id: id('a'), image: img(4), title: 'Pools & clubhouses' },
          { id: id('a'), image: img(29), title: 'Entrances & plazas' },
          { id: id('a'), image: img(32), title: 'Walkways & passages' },
          { id: id('a'), image: img(16), title: 'Factories & warehouses' },
          { id: id('a'), image: img(33), title: 'Greenhouses' },
        ],
      },
      {
        id: id('s'), type: 'stats', floats: [],
        label: 'E · By the numbers',
        title: 'Years of building with light, measured.',
        items: [
          { id: id('n'), value: '15+ yrs', text: 'Of experience in roofing and steel fabrication.' },
          { id: id('n'), value: '500+', text: 'Projects delivered — domes, skylights, canopies and sheds.' },
          { id: id('n'), value: '300+', text: 'Clients served — homeowners, builders, architects and industry.' },
          { id: id('n'), value: '1 Team', text: 'Design, fabrication and installation under one roof.' },
        ],
      },
      {
        id: id('s'), type: 'projects', floats: [],
        label: 'F · Selected work',
        title: 'Featured projects.',
        text: 'A growing portfolio across homes, offices, campuses and industry. Each one a reference for the next.',
        items: projects,
        cta: { label: 'View all projects →', href: '/projects' },
      },
      {
        id: id('s'), type: 'process', floats: [],
        label: 'G · How we work',
        title: 'From site visit to handover.',
        items: [
          { id: id('r'), num: '01', title: 'Site survey', text: 'We visit, measure and understand how the space will be used.' },
          { id: id('r'), num: '02', title: 'Design & quote', text: 'Structural design, sheet selection and a clear, itemised estimate.' },
          { id: id('r'), num: '03', title: 'Fabrication', text: 'Steel work is cut, welded and painted in our workshop.' },
          { id: id('r'), num: '04', title: 'Installation', text: 'Our crew installs, seals and hands over a clean, finished site.' },
        ],
      },
      {
        id: id('s'), type: 'gallery', anchor: 'gallery-preview', floats: [],
        label: 'H · Gallery',
        title: 'Recent work on site.',
        items: gallery.slice(0, 12),
        cta: { label: 'See the full gallery →', href: '/projects#gallery' },
      },
      cta(),
      {
        id: id('s'), type: 'contact', anchor: 'contact', floats: [],
        label: 'I · Contact',
        title: 'Start a project.',
        text: 'Tell us about your site and what you would like to build. We usually reply within one working day.',
        formTitle: 'Request a quote',
        services: 'Domes & skylights, Canopies & car porches, Walkways & corridors, PEB & steel structures, Pool & terrace enclosures, Industrial roofing, Other',
        submitLabel: 'Send enquiry',
        successText: 'Thank you! We have received your enquiry and will be in touch shortly.',
      },
    ],
  };

  const projectsPage = {
    title: 'Projects',
    seo: {
      title: 'Projects & Gallery | Sharma Engineering',
      description: 'Selected domes, skylights, canopies, enclosures and steel structures by Sharma Engineering.',
    },
    sections: [
      {
        id: id('s'), type: 'pageHeader', floats: [],
        label: 'PROJECTS',
        title: 'Our work, in daylight.',
        text: 'Domes, skylights, canopies, walkways, enclosures and steel structures — designed, fabricated and installed by our team.',
        image: img(28),
      },
      {
        id: id('s'), type: 'projects', floats: [],
        label: 'A · Selected work',
        title: 'Featured projects.',
        text: 'A few of the projects we are proud of.',
        items: [...projects.map((p) => ({ ...p, id: id('p'), meta: p.meta.map((m) => ({ ...m, id: id('m') })) })), ...moreProjects],
        cta: { label: 'Discuss your project →', href: '/#contact' },
      },
      {
        id: id('s'), type: 'gallery', anchor: 'gallery', floats: [],
        label: 'B · Gallery',
        title: 'From the site.',
        items: gallery.map((g) => ({ ...g, id: id('g') })),
        cta: { label: '', href: '' },
      },
      cta(),
    ],
  };

  return { global, pages: { home, projects: projectsPage } };
}
