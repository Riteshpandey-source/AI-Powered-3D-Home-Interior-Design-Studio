import type { CatalogFurnitureItem, FurnitureCategory } from '../types/furniture';

export const FURNITURE_CATEGORIES: { id: FurnitureCategory; label: string; icon: string }[] = [
  { id: 'sofas', label: 'Sofas & Sectionals', icon: 'Armchair' },
  { id: 'beds', label: 'Beds', icon: 'Bed' },
  { id: 'wardrobes', label: 'Wardrobes & Storage', icon: 'Archive' },
  { id: 'coffee_tables', label: 'Coffee Tables', icon: 'Table' },
  { id: 'dining_tables', label: 'Dining Tables', icon: 'Utensils' },
  { id: 'chairs', label: 'Chairs & Lounges', icon: 'Smile' },
  { id: 'tv_units', label: 'TV Units & Media', icon: 'Tv' },
  { id: 'cabinets', label: 'Kitchen Cabinets', icon: 'Layers' },
  { id: 'lighting', label: 'Decorative Lighting', icon: 'Lamp' },
  { id: 'plants', label: 'Indoor Plants', icon: 'Flower' }
];

export const FURNITURE_ASSET_CATALOG: CatalogFurnitureItem[] = [
  // 1. SOFAS & SECTIONALS
  {
    id: 'sofa_boucle_sectional',
    category: 'sofas',
    name: 'Palazzo Bouclé Modular Sectional',
    description: 'Generous multi-piece L-shaped sectional in rich textured ivory bouclé wool.',
    thumbnail: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=500&q=80',
    defaultScale: [2.6, 0.88, 1.8],
    defaultColor: '#EFEBE2',
    defaultMaterialType: 'fabric_ivory_boucle',
    tags: ['luxury', 'contemporary', 'curved', 'comfortable']
  },
  {
    id: 'sofa_leather_chesterfield',
    category: 'sofas',
    name: 'Saddle Leather 3-Seater Sofa',
    description: 'Cognac pull-up leather tailored sofa with deep button tufting and walnut peg legs.',
    thumbnail: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=500&q=80',
    defaultScale: [2.3, 0.85, 0.95],
    defaultColor: '#874B28',
    defaultMaterialType: 'fabric_cognac_leather',
    tags: ['classic', 'leather', 'warm', 'industrial']
  },

  // 2. BEDS
  {
    id: 'bed_king_upholstered',
    category: 'beds',
    name: 'Monolith King Upholstered Platform Bed',
    description: 'Low-profile king platform bed with winged fluted headboard and integrated linen rail.',
    thumbnail: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=500&q=80',
    defaultScale: [2.1, 1.25, 2.3],
    defaultColor: '#E2DDD0',
    defaultMaterialType: 'fabric_ivory_boucle',
    tags: ['bedroom', 'king', 'platform', 'luxury']
  },
  {
    id: 'bed_floating_oak',
    category: 'beds',
    name: 'Floating Blonde Oak Bed & Nightstands',
    description: 'Minimalist Japandi floating solid oak bed frame with dual cantilevered side ledges.',
    thumbnail: 'https://images.unsplash.com/photo-1540518614846-7ede433c4570?auto=format&fit=crop&w=500&q=80',
    defaultScale: [2.2, 0.95, 2.2],
    defaultColor: '#CBB493',
    defaultMaterialType: 'wood_european_oak',
    tags: ['japandi', 'minimalist', 'oak', 'floating']
  },

  // 3. WARDROBES
  {
    id: 'wardrobe_fluted_walnut',
    category: 'wardrobes',
    name: 'Atelier 4-Door Fluted Walnut Wardrobe',
    description: 'Floor-to-ceiling architectural wardrobe with fluted tambour doors and brass recessed handles.',
    thumbnail: 'https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=500&q=80',
    defaultScale: [2.0, 2.4, 0.65],
    defaultColor: '#523420',
    defaultMaterialType: 'wood_american_walnut',
    tags: ['storage', 'wardrobe', 'fluted', 'walnut']
  },
  {
    id: 'wardrobe_glass_sliding',
    category: 'wardrobes',
    name: 'Lumina Smoked Glass Armoire',
    description: 'Modern black anodized aluminum wardrobe with illuminated fluted smoked glass doors.',
    thumbnail: 'https://images.unsplash.com/photo-1616046229478-9901c5536a45?auto=format&fit=crop&w=500&q=80',
    defaultScale: [1.8, 2.35, 0.6],
    defaultColor: '#222224',
    defaultMaterialType: 'metal_matte_black',
    tags: ['modern', 'glass', 'sleek', 'minimalist']
  },

  // 4. COFFEE TABLES
  {
    id: 'table_walnut_oval',
    category: 'coffee_tables',
    name: 'Sculptural Walnut Oval Coffee Table',
    description: 'Solid organic curved American walnut coffee table with tapered tripod legs.',
    thumbnail: 'https://images.unsplash.com/photo-1533090481720-856c6e3c1fdc?auto=format&fit=crop&w=500&q=80',
    defaultScale: [1.3, 0.45, 0.75],
    defaultColor: '#523420',
    defaultMaterialType: 'wood_american_walnut',
    tags: ['living', 'table', 'organic', 'wood']
  },
  {
    id: 'table_marble_brass_nested',
    category: 'coffee_tables',
    name: 'Calacatta Marble & Brass Tiered Table',
    description: 'Double nested coffee tables with Calacatta gold honed marble and champagne brass rims.',
    thumbnail: 'https://images.unsplash.com/photo-1577140917170-285929fb55b7?auto=format&fit=crop&w=500&q=80',
    defaultScale: [1.1, 0.48, 1.1],
    defaultColor: '#F7F5EE',
    defaultMaterialType: 'marble_calacatta_gold',
    tags: ['luxury', 'marble', 'brass', 'nested']
  },

  // 5. DINING TABLES
  {
    id: 'dining_solid_oak_6p',
    category: 'dining_tables',
    name: 'Maison 8-Seater French Oak Dining Table',
    description: 'Grand architectural plank tabletop with chamfered pillared pedestal legs.',
    thumbnail: 'https://images.unsplash.com/photo-1615066390971-03e4e1c36ddf?auto=format&fit=crop&w=500&q=80',
    defaultScale: [2.4, 0.76, 1.05],
    defaultColor: '#CBB493',
    defaultMaterialType: 'wood_european_oak',
    tags: ['dining', 'large', 'oak', 'entertaining']
  },

  // 6. CHAIRS & LOUNGES
  {
    id: 'chair_boucle_swivel',
    category: 'chairs',
    name: 'Cocoon Bouclé Swivel Lounge Armchair',
    description: 'Sculptural tub-backed accent armchair with smooth 360-degree concealed swivel mechanism.',
    thumbnail: 'https://images.unsplash.com/photo-1580481077114-1e7552277884?auto=format&fit=crop&w=500&q=80',
    defaultScale: [0.88, 0.82, 0.88],
    defaultColor: '#EFEBE2',
    defaultMaterialType: 'fabric_ivory_boucle',
    tags: ['accent', 'swivel', 'boucle', 'cozy']
  },
  {
    id: 'chair_brass_velvet_dining',
    category: 'chairs',
    name: 'Symphony Velvet & Brass Dining Chair',
    description: 'Curved burgundy velvet dining chair with slender satin brass legs.',
    thumbnail: 'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=500&q=80',
    defaultScale: [0.55, 0.85, 0.58],
    defaultColor: '#800020',
    defaultMaterialType: 'paint_royal_burgundy',
    tags: ['dining', 'chair', 'brass', 'burgundy']
  },

  // 7. TV UNITS & MEDIA
  {
    id: 'tv_fluted_console_oled',
    category: 'tv_units',
    name: 'Fluted Media Credenza & 75" Wall OLED',
    description: 'Slatted walnut lowboard with acoustically transparent cloth doors and mounted 4K OLED display.',
    thumbnail: 'https://images.unsplash.com/photo-1593784991095-a205069470b6?auto=format&fit=crop&w=500&q=80',
    defaultScale: [2.4, 0.55, 0.45],
    defaultColor: '#523420',
    defaultMaterialType: 'wood_american_walnut',
    tags: ['media', 'tv', 'entertainment', 'fluted']
  },

  // 8. KITCHEN CABINETS
  {
    id: 'cabinet_island_waterfall',
    category: 'cabinets',
    name: 'Architectural Kitchen Island & Barstools',
    description: 'Calacatta waterfall quartz kitchen island with fluted dark oak cabinetry and integrated seating.',
    thumbnail: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=500&q=80',
    defaultScale: [2.5, 0.92, 1.1],
    defaultColor: '#1C1C1E',
    defaultMaterialType: 'marble_calacatta_gold',
    tags: ['kitchen', 'island', 'cabinetry', 'bar']
  },

  // 9. DECORATIVE LIGHTING
  {
    id: 'light_arc_brass_floor',
    category: 'lighting',
    name: 'Arco Brushed Brass Oversized Floor Lamp',
    description: 'Sweeping parabolic cantilever brass arm extending over the seating area with marble base.',
    thumbnail: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=500&q=80',
    defaultScale: [0.45, 2.15, 1.5],
    defaultColor: '#D4AF37',
    defaultMaterialType: 'metal_brushed_brass',
    tags: ['lighting', 'floor lamp', 'brass', 'sculptural']
  },

  // 10. INDOOR PLANTS
  {
    id: 'plant_fiddle_leaf_large',
    category: 'plants',
    name: 'Fiddle Leaf Fig in Fluted Ceramic Pot',
    description: 'Lush tropical ficus lyrata tree in a handmade matte off-white architectural planter.',
    thumbnail: 'https://images.unsplash.com/photo-1614594975525-e45190c55d0b?auto=format&fit=crop&w=500&q=80',
    defaultScale: [0.75, 1.8, 0.75],
    defaultColor: '#2D5A27',
    tags: ['plant', 'nature', 'indoor', 'greenery']
  },
  {
    id: 'plant_monstera_pedestal',
    category: 'plants',
    name: 'Monstera Deliciosa on Terracotta Stand',
    description: 'Broad split-leaf monstera in handcrafted warm terracotta pottery.',
    thumbnail: 'https://images.unsplash.com/photo-1598880940371-c756e015fea1?auto=format&fit=crop&w=500&q=80',
    defaultScale: [0.65, 1.35, 0.65],
    defaultColor: '#2F6627',
    tags: ['plant', 'terracotta', 'monstera', 'botanical']
  }
];

