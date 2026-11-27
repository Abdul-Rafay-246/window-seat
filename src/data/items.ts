// ---------------------------------------------------------------------------
// Cabin items, souvenirs and finishes. Every item has a pixel painter `kind`
// (see art/items.ts) and an unlock rule. City souvenirs/decor are granted when
// that city's challenge is completed; milestones unlock with postcards.
// ---------------------------------------------------------------------------

export type ItemCategory = 'furniture' | 'decoration' | 'souvenir' | 'wallpaper' | 'floor' | 'curtain';
export type Mount = 'wall' | 'floor' | 'table';

export type ItemKind =
  | 'shell' | 'truck-panel' | 'kite' | 'frame' | 'cloth' | 'rug' | 'lantern' | 'sign' | 'kettle' | 'poster' | 'vase'
  | 'lamp-camel' | 'bangles' | 'chappal' | 'basket' | 'pinecone' | 'mini' | 'ball' | 'scroll' | 'books' | 'figurine'
  | 'jar' | 'fan' | 'cart' | 'charpai' | 'magnet' | 'bell' | 'flowers' | 'plant' | 'box' | 'chair' | 'salt-lamp'
  | 'ticket' | 'topi' | 'drum' | 'pakhi' | 'boat' | 'instrument' | 'hat' | 'fossil' | 'hockey' | 'bat' | 'sack'
  | 'cushion' | 'table' | 'bookshelf' | 'berth' | 'lamp-floor' | 'radio' | 'map' | 'train-model' | 'clock' | 'plaque' | 'thermos';

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  mount: Mount;
  kind: ItemKind;
  c: string[]; // colours / params (for 'mini', c[0] is a landmark id)
  desc: string;
  unlock: { start?: boolean; city?: string; postcards?: number };
}

const it = (id: string, name: string, category: ItemCategory, mount: Mount, kind: ItemKind, c: string[], desc: string, unlock: ItemDef['unlock']): ItemDef =>
  ({ id, name, category, mount, kind, c, desc, unlock });

export const ITEMS: ItemDef[] = [
  // ---- starters ----
  it('f-thermos', 'Railway Thermos', 'furniture', 'table', 'thermos', ['#2f6b4f', '#c9c9c9'], 'Every journey begins with tea.', { start: true }),
  it('f-money-plant', 'Money Plant', 'decoration', 'table', 'plant', ['#4f9a5a', '#b56a3a'], 'Grows anywhere, even on a train.', { start: true }),
  it('f-ticket-first', 'First Ticket', 'souvenir', 'wall', 'ticket', ['#e8d9b0', 'KARACHI'], 'Your very first Window Seat ticket.', { start: true }),
  // ---- milestones ----
  it('f-bookshelf', 'Travel Bookshelf', 'furniture', 'floor', 'bookshelf', ['#7a4a2f', '#5a3420'], 'For guidebooks, poetry and timetables.', { postcards: 2 }),
  it('f-lamp-floor', 'Brass Floor Lamp', 'furniture', 'floor', 'lamp-floor', ['#c9a24a', '#f2e6c4'], 'Warm light for long nights.', { postcards: 3 }),
  it('f-berth', 'Sleeper Berth', 'furniture', 'floor', 'berth', ['#7a2f36', '#efe2c4'], 'A proper bed for the overnight runs.', { postcards: 5 }),
  it('f-radio', 'Vintage Radio', 'furniture', 'table', 'radio', ['#8a5a36', '#e8d9b0'], 'Plays old film songs, mostly static.', { postcards: 7 }),
  it('f-map', 'Map of the Line', 'decoration', 'wall', 'map', ['#efe2c4', '#2f6c52'], 'Every station you have seen, inked by hand.', { postcards: 9 }),
  it('f-train-model', 'Model Locomotive', 'decoration', 'table', 'train-model', ['#2f6b4f', '#f2d27a'], 'A tiny diesel with a big whistle.', { postcards: 12 }),
  it('f-table', 'Carved Tea Table', 'furniture', 'floor', 'table', ['#8a5a36', '#6b4329'], 'Room for more cups.', { postcards: 15 }),
  it('f-clock', 'Station Wall Clock', 'decoration', 'wall', 'clock', ['#4a5058', '#f4f2ea'], 'Always five minutes fast, like all good station clocks.', { postcards: 20 }),
  it('f-golden-ticket', 'Golden Ticket', 'souvenir', 'wall', 'ticket', ['#e8c25a', 'ALL LINES'], 'For travellers who have seen half the country.', { postcards: 25 }),
  it('f-plaque', 'Window Seat Plaque', 'decoration', 'wall', 'plaque', ['#c9a24a', '#5a3420'], 'Awarded for visiting all 50 cities.', { postcards: 50 }),
  // ---- finishes ----
  it('wp-wood', 'Teak Panels', 'wallpaper', 'wall', 'frame', ['#8a4a2f', '#a65a36', '#6b3420'], 'The classic railway-carriage look.', { start: true }),
  it('wp-truck', 'Truck-Art Wallpaper', 'wallpaper', 'wall', 'frame', ['#1f4f8f', '#e8c23a', '#c0392b', '#2f8a5a'], 'Peacocks and flowers, Karachi style.', { city: 'karachi' }),
  it('wp-mughal', 'Mughal Floral', 'wallpaper', 'wall', 'frame', ['#efe2c4', '#b9633f', '#4f8a5a'], 'Inspired by pietra dura in Lahore Fort.', { city: 'lahore' }),
  it('wp-kashi', 'Multani Blue Tiles', 'wallpaper', 'wall', 'frame', ['#f2ede2', '#2c6fb0', '#5f9ad4'], 'Kashi tilework from the City of Saints.', { city: 'multan' }),
  it('wp-ajrak', 'Ajrak Print', 'wallpaper', 'wall', 'frame', ['#8e2b2b', '#2f3f7f', '#f2e6d0'], 'Block-printed in deep red and indigo.', { city: 'hyderabad' }),
  it('wp-pine', 'Pine Cabin', 'wallpaper', 'wall', 'frame', ['#c9a274', '#b08a5c', '#8a6a44'], 'Smells faintly of the Hazara hills.', { city: 'abbottabad' }),
  it('wp-modern', 'Margalla Green', 'wallpaper', 'wall', 'frame', ['#5f9a7a', '#7fb89a', '#4a7a60'], 'Calm as a capital morning.', { city: 'islamabad' }),
  it('fl-wood', 'Wooden Floor', 'floor', 'floor', 'frame', ['#6b4329', '#7a4f32'], 'Polished by a million footsteps.', { start: true }),
  it('fl-tiles', 'Checker Tiles', 'floor', 'floor', 'frame', ['#efe6d4', '#3a3a44'], 'Like an old station waiting room.', { postcards: 4 }),
  it('fl-carpet', 'Red Carpet', 'floor', 'floor', 'frame', ['#8e2b2b', '#b8453a'], 'Fit for a Nawab.', { city: 'bahawalpur' }),
  it('fl-chatai', 'Chatai Mat', 'floor', 'floor', 'frame', ['#d9b880', '#b8955c'], 'Woven palm-leaf matting from Sindh.', { city: 'sukkur' }),
  it('fl-terrazzo', 'Terrazzo', 'floor', 'floor', 'frame', ['#d9d4c8', '#8a8478'], 'Speckled stone from colonial stations.', { city: 'rawalpindi' }),
  it('cu-red', 'Velvet Curtains', 'curtain', 'wall', 'cloth', ['#a8333a', '#7a2028'], 'Deep red, like an old first-class carriage.', { start: true }),
  it('cu-floral', 'Floral Lawn', 'curtain', 'wall', 'cloth', ['#f2d24a', '#e86aa0'], 'Printed in Faisalabad.', { city: 'faisalabad' }),
  it('cu-ajrak', 'Ajrak Curtains', 'curtain', 'wall', 'cloth', ['#8e2b2b', '#2f3f7f'], 'Sindhi indigo and madder red.', { city: 'tandoadam' }),
  it('cu-green', 'Railway Green', 'curtain', 'wall', 'cloth', ['#2f6b4f', '#204c38'], 'Official issue. Very official.', { postcards: 6 }),
  it('cu-lace', 'White Lace', 'curtain', 'wall', 'cloth', ['#f4f0e6', '#d9d2c2'], 'Lets the morning light in.', { city: 'sialkot' }),

  // ---- city souvenirs (sv-*) and decorations (dc-*) ----
  it('sv-karachi', 'Clifton Seashell', 'souvenir', 'table', 'shell', ['#f2d2c0', '#e0a890'], 'Picked up on Clifton beach at low tide.', { city: 'karachi' }),
  it('dc-karachi', 'Truck-Art Panel', 'decoration', 'wall', 'truck-panel', ['#1f4f8f', '#e8c23a', '#c0392b'], 'Painted by a Karachi truck artist with a peacock and a train.', { city: 'karachi' }),
  it('sv-lahore', 'Basant Kite', 'souvenir', 'wall', 'kite', ['#e8503a', '#f2d24a'], 'A patang from the walled city.', { city: 'lahore' }),
  it('dc-lahore', 'Mughal Miniature', 'decoration', 'wall', 'frame', ['#c9a24a', 'badshahi'], 'A tiny painting of the Badshahi Mosque at dusk.', { city: 'lahore' }),
  it('sv-faisalabad', 'Lawn Fabric Bolt', 'souvenir', 'table', 'cloth', ['#f2d24a', '#3f7fc2'], 'Freshly printed, still smelling of dye.', { city: 'faisalabad' }),
  it('dc-faisalabad', 'Handloom Rug', 'decoration', 'floor', 'rug', ['#3f7fc2', '#f2d24a', '#c0453a'], 'Woven on a Faisalabad handloom.', { city: 'faisalabad' }),
  it('sv-rawalpindi', 'Engine Driver\'s Lantern', 'souvenir', 'table', 'lantern', ['#c0392b', '#ffd98a'], 'Chacha Ghulam Rasool\'s old signal lamp.', { city: 'rawalpindi' }),
  it('dc-rawalpindi', 'Old Station Sign', 'decoration', 'wall', 'sign', ['#2f6c52', 'PINDI'], 'Enamel sign from a closed halt.', { city: 'rawalpindi' }),
  it('sv-gujranwala', 'Ceramic Teapot', 'souvenir', 'table', 'kettle', ['#e8e4dc', '#3f7fc2'], 'Gujranwala ceramics, still warm.', { city: 'gujranwala' }),
  it('dc-gujranwala', 'Dangal Poster', 'decoration', 'wall', 'poster', ['#c0453a', '#f2d24a'], 'A hand-painted wrestling bout poster.', { city: 'gujranwala' }),
  it('sv-multan', 'Blue Pottery Vase', 'souvenir', 'table', 'vase', ['#2c6fb0', '#f2ede2'], 'Glazed in Multani blue.', { city: 'multan' }),
  it('dc-multan', 'Camel-Skin Lamp', 'decoration', 'floor', 'lamp-camel', ['#e8a23a', '#c0453a'], 'Hand-painted, glows like a sunset.', { city: 'multan' }),
  it('sv-hyderabad', 'Glass Bangles', 'souvenir', 'table', 'bangles', ['#e8503a', '#3f7fc2', '#f2d24a'], 'From Resham Gali. Fragile, like hearts.', { city: 'hyderabad' }),
  it('dc-hyderabad', 'Ajrak Hanging', 'decoration', 'wall', 'cloth', ['#8e2b2b', '#2f3f7f'], 'A block-printed ajrak for the wall.', { city: 'hyderabad' }),
  it('sv-peshawar', 'Peshawari Chappals', 'souvenir', 'floor', 'chappal', ['#6b3f26', '#a5774c'], 'Sturdy enough for the Khyber.', { city: 'peshawar' }),
  it('dc-peshawar', 'Copper Qehwa Kettle', 'decoration', 'table', 'kettle', ['#c87a4a', '#e8a070'], 'Green tea tastes better from copper.', { city: 'peshawar' }),
  it('sv-quetta', 'Dry Fruit Basket', 'souvenir', 'table', 'basket', ['#a87a46', '#8a5a2a'], 'Almonds, apricots and walnuts.', { city: 'quetta' }),
  it('dc-quetta', 'Balochi Mirror-work', 'decoration', 'wall', 'cloth', ['#c0392b', '#f2d24a'], 'Embroidery that catches the light.', { city: 'quetta' }),
  it('sv-islamabad', 'Margalla Pine Cone', 'souvenir', 'table', 'pinecone', ['#8a5a36'], 'From the trail to Daman-e-Koh.', { city: 'islamabad' }),
  it('dc-islamabad', 'Faisal Mosque Model', 'decoration', 'table', 'mini', ['faisal-mosque'], 'A desk-sized model of the tent-shaped mosque.', { city: 'islamabad' }),
  it('sv-sargodha', 'Kinnow Crate', 'souvenir', 'floor', 'basket', ['#a87a46', '#f2a031'], 'The sweetest crate of the season.', { city: 'sargodha' }),
  it('dc-sargodha', 'Orchard Painting', 'decoration', 'wall', 'frame', ['#7a5a3a', 'orchard'], 'Orange trees in winter sun.', { city: 'sargodha' }),
  it('sv-sialkot', 'Hand-stitched Football', 'souvenir', 'floor', 'ball', ['#f4f2ec'], '32 panels, stitched in under three hours.', { city: 'sialkot' }),
  it('dc-sialkot', 'Iqbal Poetry Scroll', 'decoration', 'wall', 'scroll', ['#efe2c4', '#5a3420'], '"Sitaron se aage jahan aur bhi hain."', { city: 'sialkot' }),
  it('sv-bahawalpur', 'Bahawalpuri Khussa', 'souvenir', 'floor', 'chappal', ['#c9a24a', '#c0392b'], 'Embroidered slippers fit for a palace.', { city: 'bahawalpur' }),
  it('dc-bahawalpur', 'Derawar Fort Model', 'decoration', 'table', 'mini', ['derawar-fort'], 'A sandy miniature of the desert fort.', { city: 'bahawalpur' }),
  it('sv-jhang', 'Book of Heer', 'souvenir', 'table', 'books', ['#7a2f36', '#c9a24a'], 'Waris Shah\'s verses, well thumbed.', { city: 'jhang' }),
  it('dc-jhang', 'Phulkari Hanging', 'decoration', 'wall', 'cloth', ['#c0392b', '#f2a031'], 'Flower-work embroidery from Punjab.', { city: 'jhang' }),
  it('sv-sheikhupura', 'Antelope Figurine', 'souvenir', 'table', 'figurine', ['#c9a274', '#6b4a2f'], 'In memory of an emperor\'s friend.', { city: 'sheikhupura' }),
  it('dc-sheikhupura', 'Hiran Minar Model', 'decoration', 'table', 'mini', ['hiran-minar'], 'Tower, tank and all.', { city: 'sheikhupura' }),
  it('sv-gujrat', 'Clay Matka', 'souvenir', 'floor', 'jar', ['#b56a3a', '#8a4a2a'], 'Keeps water cool, like Sohni\'s pot.', { city: 'gujrat' }),
  it('dc-gujrat', 'Pedestal Fan', 'decoration', 'floor', 'fan', ['#3f7a9a', '#c9c9c9'], 'Made in Gujrat. Spins with dignity.', { city: 'gujrat' }),
  it('sv-sukkur', 'Indus Dolphin Figurine', 'souvenir', 'table', 'figurine', ['#8a9aa6', '#5a6a76'], 'The shy, blind river dolphin.', { city: 'sukkur' }),
  it('dc-sukkur', 'Lansdowne Bridge Model', 'decoration', 'table', 'mini', ['lansdowne-bridge'], 'Iron spans in miniature.', { city: 'sukkur' }),
  it('sv-larkana', 'Priest-King Replica', 'souvenir', 'table', 'figurine', ['#e8dcc0', '#a89a7a'], 'The famous bust from Mohenjo-daro.', { city: 'larkana' }),
  it('dc-larkana', 'Indus Seal Print', 'decoration', 'wall', 'frame', ['#c38a5c', 'mohenjo-daro'], 'A print of the ruined city at sunrise.', { city: 'larkana' }),
  it('sv-sahiwal', 'Harappan Toy Cart', 'souvenir', 'table', 'cart', ['#c08758', '#8a5a3a'], 'A clay cart, 4,000 years old in design.', { city: 'sahiwal' }),
  it('dc-sahiwal', 'Harappa Painting', 'decoration', 'wall', 'frame', ['#7a5a3a', 'harappa'], 'Brick ruins under a wide sky.', { city: 'sahiwal' }),
  it('sv-okara', 'Brass Milk Can', 'souvenir', 'floor', 'jar', ['#c9a24a', '#a58030'], 'Nani Zubaida insisted.', { city: 'okara' }),
  it('dc-okara', 'Charpai', 'furniture', 'floor', 'charpai', ['#8a5a36', '#e8d9b0'], 'The woven bed of every courtyard.', { city: 'okara' }),
  it('sv-rahimyarkhan', 'Minara Magnet', 'souvenir', 'wall', 'magnet', ['#b97d50', 'pattan-minara'], 'A fridge magnet, no fridge required.', { city: 'rahimyarkhan' }),
  it('dc-rahimyarkhan', 'Ralli Quilt', 'decoration', 'wall', 'cloth', ['#c0392b', '#2f5f9a'], 'A patchwork of a hundred stories.', { city: 'rahimyarkhan' }),
  it('sv-kasur', 'Kasuri Methi Jar', 'souvenir', 'table', 'jar', ['#5f8a44', '#3f6a2a'], 'Dried fenugreek; makes everything better.', { city: 'kasur' }),
  it('dc-kasur', 'Kafi Poster', 'decoration', 'wall', 'poster', ['#3f8f6a', '#f2d24a'], 'Bulleh Shah\'s verse in bold calligraphy.', { city: 'kasur' }),
  it('sv-dgkhan', 'Camel Bell', 'souvenir', 'wall', 'bell', ['#c9a24a', '#8a6a2a'], 'Rings like a caravan.', { city: 'dgkhan' }),
  it('dc-dgkhan', 'Balochi Rug', 'decoration', 'floor', 'rug', ['#7a2f36', '#efe2c4', '#2f3f5f'], 'Geometric and warm.', { city: 'dgkhan' }),
  it('sv-wah', 'Garden Rose', 'souvenir', 'table', 'flowers', ['#e8503a', '#4f8a44'], 'From the Mughal beds of Wah.', { city: 'wah' }),
  it('dc-wah', 'Cypress Planter', 'decoration', 'floor', 'plant', ['#2f5a3e', '#8a5a36'], 'A tiny Mughal garden.', { city: 'wah' }),
  it('sv-mardan', 'Gandhara Head Replica', 'souvenir', 'table', 'figurine', ['#a8a29a', '#7a746c'], 'Stone-grey and serene.', { city: 'mardan' }),
  it('dc-mardan', 'Takht-i-Bahi Print', 'decoration', 'wall', 'frame', ['#6b5a42', 'takht-i-bahi'], 'The monastery on its hill.', { city: 'mardan' }),
  it('sv-hafizabad', 'Basmati Sack', 'souvenir', 'floor', 'sack', ['#e8dcc0', '#4f8a44'], 'Long grain, long journey.', { city: 'hafizabad' }),
  it('dc-hafizabad', 'Paddy Field Painting', 'decoration', 'wall', 'frame', ['#5a7a3a', 'silos'], 'Rice mills at harvest time.', { city: 'hafizabad' }),
  it('sv-chiniot', 'Carved Wooden Box', 'souvenir', 'table', 'box', ['#8a5a36', '#c9a274'], 'Brass inlay, Chinioti carving.', { city: 'chiniot' }),
  it('dc-chiniot', 'Chinioti Carved Chair', 'furniture', 'floor', 'chair', ['#7a4a2f', '#c9a274'], 'Every leg carved by hand.', { city: 'chiniot' }),
  it('sv-jhelum', 'Khewra Salt Lamp', 'souvenir', 'table', 'salt-lamp', ['#f2a0a0', '#e07a7a'], 'Pink salt from the Salt Range.', { city: 'jhelum' }),
  it('dc-jhelum', 'Rohtas Fort Model', 'decoration', 'table', 'mini', ['rohtas-fort'], 'Sher Shah Suri\'s gate, shrunk.', { city: 'jhelum' }),
  it('sv-kamoke', 'Grain Scale', 'souvenir', 'table', 'bell', ['#9a9a9a', '#6a6a6a'], 'Haji Latif\'s second-best scale.', { city: 'kamoke' }),
  it('dc-kamoke', 'Rice Harvest Calendar', 'decoration', 'wall', 'poster', ['#5f8a44', '#f2d24a'], 'Every page a different field.', { city: 'kamoke' }),
  it('sv-khanewal', 'Ticket Punch', 'souvenir', 'wall', 'ticket', ['#c9d6e0', 'KHANEWAL JN'], 'Click-clack, the sound of travel.', { city: 'khanewal' }),
  it('dc-khanewal', 'Signal Lamp', 'decoration', 'floor', 'lantern', ['#2f6c52', '#7fe07f'], 'Green for go.', { city: 'khanewal' }),
  it('sv-sadiqabad', 'Bhong Mosque Model', 'souvenir', 'table', 'mini', ['bhong-mosque'], 'Golden domes in miniature.', { city: 'sadiqabad' }),
  it('dc-sadiqabad', 'Mirror-work Lamp', 'decoration', 'floor', 'lamp-camel', ['#f2d24a', '#2f5f9a'], 'Throws stars on the ceiling.', { city: 'sadiqabad' }),
  it('sv-turbat', 'Box of Kech Dates', 'souvenir', 'table', 'basket', ['#8a5a2a', '#5a2a1a'], 'The sweetest dates you will ever taste.', { city: 'turbat' }),
  it('dc-turbat', 'Balochi Embroidery', 'decoration', 'wall', 'cloth', ['#2f4f8f', '#f2d24a'], 'Months of stitches in one panel.', { city: 'turbat' }),
  it('sv-mirpurkhas', 'Sindhri Mango', 'souvenir', 'table', 'basket', ['#a87a46', '#e8c23a'], 'Defended against all comers.', { city: 'mirpurkhas' }),
  it('dc-mirpurkhas', 'Sindhi Topi', 'decoration', 'table', 'topi', ['#b0302c', '#f2d24a'], 'Mirror-work cap with a cut-out front.', { city: 'mirpurkhas' }),
  it('sv-muridke', 'Pointsman\'s Badge', 'souvenir', 'wall', 'magnet', ['#c9a24a', 'water-tower'], 'Shiny, official, slightly bent.', { city: 'muridke' }),
  it('dc-muridke', 'Brass Station Bell', 'decoration', 'wall', 'bell', ['#c9a24a', '#8a6a2a'], 'Ding! Train approaching.', { city: 'muridke' }),
  it('sv-khanpur', 'Junction Clock Magnet', 'souvenir', 'wall', 'magnet', ['#4a5058', 'water-tower'], 'Tick-tock, little junction.', { city: 'khanpur' }),
  it('dc-khanpur', 'Water Tower Model', 'decoration', 'table', 'mini', ['water-tower'], 'Where steam engines drank.', { city: 'khanpur' }),
  it('sv-bahawalnagar', 'Folk Dhol', 'souvenir', 'floor', 'drum', ['#c0392b', '#e8d9b0'], 'For calling the rain.', { city: 'bahawalnagar' }),
  it('dc-bahawalnagar', 'Fort Abbas Model', 'decoration', 'table', 'mini', ['fort-abbas'], 'Desert walls in miniature.', { city: 'bahawalnagar' }),
  it('sv-kohat', 'Guava Basket', 'souvenir', 'table', 'basket', ['#a87a46', '#9ac24a'], 'Pink inside, as promised.', { city: 'kohat' }),
  it('dc-kohat', 'Kohat Tunnel Print', 'decoration', 'wall', 'frame', ['#6b5a42', 'kohat-tunnel'], 'Light at the end of it.', { city: 'kohat' }),
  it('sv-muzaffargarh', 'Woven Hand Fan', 'souvenir', 'wall', 'pakhi', ['#d9b880', '#c0392b'], 'A pakhi for hot afternoons.', { city: 'muzaffargarh' }),
  it('dc-muzaffargarh', 'River Boat Model', 'decoration', 'table', 'boat', ['#8a5a36', '#efe2c4'], 'A flat Indus boat, built to scale.', { city: 'muzaffargarh' }),
  it('sv-abbottabad', 'Woollen Shawl', 'souvenir', 'table', 'cloth', ['#7a5a8a', '#efe2c4'], 'Hand-knit for misty mornings.', { city: 'abbottabad' }),
  it('dc-abbottabad', 'Pine Sapling', 'decoration', 'floor', 'plant', ['#2f5e48', '#7a5a3a'], 'Will be taller than the carriage someday.', { city: 'abbottabad' }),
  it('sv-mandibahauddin', 'Wheat Sheaf', 'souvenir', 'wall', 'pakhi', ['#e8c25a', '#c9a24a'], 'Golden, from canal-fed fields.', { city: 'mandibahauddin' }),
  it('dc-mandibahauddin', 'Barrage Print', 'decoration', 'wall', 'frame', ['#5a6a7a', 'barrage'], 'Gates and white water.', { city: 'mandibahauddin' }),
  it('sv-daska', 'Tape-ball Cricket Bat', 'souvenir', 'wall', 'bat', ['#d8b880', '#3a3a3a'], 'Taped handle, many sixes.', { city: 'daska' }),
  it('dc-daska', 'Bazaar Lantern', 'decoration', 'wall', 'lantern', ['#2f6c52', '#ffd98a'], 'Swings in the evening breeze.', { city: 'daska' }),
  it('sv-pakpattan', 'Shakar Box', 'souvenir', 'table', 'box', ['#4f9a6a', '#f2ede2'], 'Sugar, in honour of Baba Farid Ganjshakar.', { city: 'pakpattan' }),
  it('dc-pakpattan', 'Harmonium', 'decoration', 'floor', 'instrument', ['#7a4a2f', '#efe2c4'], 'For qawwali nights.', { city: 'pakpattan' }),
  it('sv-dikhan', 'Dhakki Dates', 'souvenir', 'table', 'basket', ['#8a5a2a', '#6a3a1a'], 'From the banks of the Indus.', { city: 'dikhan' }),
  it('dc-dikhan', 'Riverboat Painting', 'decoration', 'wall', 'frame', ['#5a7a8a', 'indus-bridge'], 'The braided Indus at dusk.', { city: 'dikhan' }),
  it('sv-jacobabad', 'Sun Hat', 'souvenir', 'wall', 'hat', ['#e1c27a', '#a8402f'], 'Essential equipment.', { city: 'jacobabad' }),
  it('dc-jacobabad', 'Clock Tower Model', 'decoration', 'table', 'mini', ['jacobabad-clock'], 'Keeps time in the heat.', { city: 'jacobabad' }),
  it('sv-chakwal', 'Salt Range Fossil', 'souvenir', 'table', 'fossil', ['#c9b89a', '#8a7a5a'], 'Fifty million years old. Handle gently.', { city: 'chakwal' }),
  it('dc-chakwal', 'Katas Raj Print', 'decoration', 'wall', 'frame', ['#6b5a42', 'katas-raj'], 'Temples around the sacred pond.', { city: 'chakwal' }),
  it('sv-khuzdar', 'River Stone Stack', 'souvenir', 'table', 'fossil', ['#4fb3b0', '#8a7a6a'], 'Balanced on the bank of the Moola.', { city: 'khuzdar' }),
  it('dc-khuzdar', 'Moola Hills Print', 'decoration', 'wall', 'frame', ['#6b5a42', 'moola-pass'], 'Folded mountains, turquoise river.', { city: 'khuzdar' }),
  it('sv-gojra', 'Hockey Stick', 'souvenir', 'wall', 'hockey', ['#a8784a', '#2f7a52'], 'Signed by Coach Zubair.', { city: 'gojra' }),
  it('dc-gojra', 'Olympic Hockey Poster', 'decoration', 'wall', 'poster', ['#2f7a52', '#f2d24a'], 'Gold medal memories.', { city: 'gojra' }),
  it('sv-vehari', 'Cotton Bouquet', 'souvenir', 'table', 'flowers', ['#f6f3ea', '#6b5a3a'], 'Soft white bolls on the stem.', { city: 'vehari' }),
  it('dc-vehari', 'Cotton Razai', 'decoration', 'floor', 'cushion', ['#e86aa0', '#f2d24a'], 'A quilt, folded neatly.', { city: 'vehari' }),
  it('sv-tandoadam', 'Ralli Cushion', 'souvenir', 'floor', 'cushion', ['#2f5f9a', '#c0392b'], 'Patchwork comfort.', { city: 'tandoadam' }),
  it('dc-tandoadam', 'Windcatcher Model', 'decoration', 'table', 'mini', ['windcatchers'], 'Catches miniature breezes.', { city: 'tandoadam' }),
  it('sv-jaranwala', 'Gur Jar', 'souvenir', 'table', 'jar', ['#9a6a2a', '#6a4a1a'], 'Fresh jaggery, still fragrant.', { city: 'jaranwala' }),
  it('dc-jaranwala', 'Bullock Cart Model', 'decoration', 'table', 'cart', ['#8a5a36', '#efe2c4'], 'Slow and steady.', { city: 'jaranwala' }),
];

export const ITEM: Record<string, ItemDef> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export const DEFAULT_WALL = 'wp-wood';
export const DEFAULT_FLOOR = 'fl-wood';
export const DEFAULT_CURTAIN = 'cu-red';
