import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  analyzeImage,
  designConsistentOutfit,
  editImage,
  applyArtisticStyle,
  GeminiServiceError,
  OutfitStyle,
} from './services/geminiService';
import { optimizeImageFile, optimizeDataUrl } from './utils/fileUtils';
import heroPortraitImg from './src/assets/images/hero_editorial_portrait_1795233781020.jpg';
import sampleRooftopImg from './src/assets/images/sample_scene_rooftop_1795233780706.jpg';
import sampleAtelierImg from './src/assets/images/sample_scene_atelier_1795233781195.jpg';

// --- Functional SVG Icon Components ---

const CameraApertureIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.6} stroke="currentColor" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
  </svg>
);

const UploadIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
  </svg>
);

const DownloadIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
  </svg>
);

const RegenerateIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0011.664 0l3.181-3.183m-4.991-2.696L7.985 5.644m0 0l3.181-3.183a8.25 8.25 0 0111.664 0l3.181 3.183" />
  </svg>
);

const PaintBrushIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4 2.245 4.5 4.5 0 008.4-2.245c0-.399-.078-.78-.22-1.128zm0 0a15.998 15.998 0 003.388-1.62m-5.043-.025a15.998 15.998 0 011.622-3.385m5.043.025a15.998 15.998 0 001.622-3.385m3.388 1.62a15.998 15.998 0 00-1.62-3.385m-1.62 3.385a15.998 15.998 0 01-3.388 1.62m-5.043-.025a15.998 15.998 0 01-1.622-3.385m5.043.025a15.998 15.998 0 00-1.622-3.385m-3.388 1.62a15.998 15.998 0 001.62 3.385m1.62-3.385a15.998 15.998 0 013.388-1.62m1.62 3.385a15.998 15.998 0 003.388-1.62m-5.043.025a15.998 15.998 0 011.622-3.385" />
  </svg>
);

const AlertIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
  </svg>
);

const CloseIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const ChevronDownIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
  </svg>
);

interface ImageData {
  file: File;
  base64: string;
  mimeType: string;
}

interface GeneratedImage {
  scene: string;
  image: string;
  id: number;
}

const scenePresets: Record<string, string[]> = {
  'Everyday Elegance': [
    'Waking up in a sunlit, minimalist bedroom with crisp white linens, stretching gracefully.',
    'Sipping a freshly brewed espresso in a modern kitchen with honed marble countertops.',
    'Applying morning skincare in front of a chic, softly illuminated bathroom mirror.',
    'Reading a hardcover book on a linen sofa with a city skyline visible through tall windows at dusk.',
    'Preparing a seasonal fruit bowl for breakfast in a bright, airy loft kitchen.',
    'Selecting an evening jacket from a tailored, warmly lit walk-in dressing room.',
    'Enjoying a quiet moment with a cup of tea and a leather-bound journal.',
    'Candidly smiling while misting potted olive trees on an architectural apartment balcony.',
  ],
  'Beauty & Glam': [
    'An intimate close-up beauty portrait framed by deep crimson roses with luminous skin.',
    'Getting hair styled in a quiet luxury salon with soft, sculpted waves.',
    'A detailed editorial shot of a fresh manicure holding a structured leather handbag.',
    'Applying signature lipstick in a backlit dressing room vanity mirror.',
    'A warm golden-hour portrait inside a vintage convertible with sunlight grazing cheekbones.',
    'Posing against a graphic tiled mirror in a high-contrast editorial powder room.',
    'Capturing a fresh hairstyle in an ornate gilded wall mirror.',
    'A poised studio portrait in a tailored silk robe under soft diffused window light.',
  ],
  'High Fashion & Red Carpet': [
    'Posing in a sculptural, jewel-toned evening gown on a stark minimalist studio cyclorama.',
    'Seated front-row at a Parisian couture runway show in classic tailored tweed.',
    'Wearing a dramatic crimson gown on a private terrace overlooking glittering skyline lights.',
    'Framed inside an architectural gallery doorway wearing an avant-garde corset silhouette.',
    'Posing for a luxury fragrance campaign in black velvet with subtle gold embroidery.',
    'Stepping out of a chauffeured sedan onto a premiere carpet with distant camera flashes.',
    'Commanding the frame in an oversized tailored suit on a brutalist concrete set.',
    'Wearing shimmering metallic pleats in crisp late-afternoon Mediterranean light.',
  ],
  'Jet-Setter Life': [
    'Relaxing in a private cabin seat with clouds illuminated by sunset outside the window.',
    'Looking out over whitewashed cliffside architecture and deep blue sea in Santorini.',
    'Lounging beside a rooftop infinity pool overlooking the dusk skyline in Dubai.',
    'Striding down a cobbled street in Milan between fashion week appointments.',
    'Enjoying an afternoon spread on the teak deck of a yacht off the Riviera.',
    'Checking into a grand Parisian hotel lobby beside structured leather travel trunks.',
    'Exploring neon-lit backstreets of Tokyo in crisp minimalist outerwear.',
    'Watching twilight settle across the water from a secluded overwater bungalow.',
  ],
  'Street Style & Off-Duty': [
    'Posing beside a matte black SUV in an understated tonal tracksuit and retro runners.',
    'Crossing a downtown intersection mid-stride in tailored trench coat and sunglasses.',
    'Sitting on stone gallery steps at night in vintage denim and a ribbed tank.',
    'Courtside at an arena wearing a cropped vintage jersey styled with tailored trousers.',
    'Walking with an iced matcha in an oversized wool coat and studio headphones.',
    'Taking a reflection shot inside a brushed-steel elevator showing layered streetwear.',
    'Leaning against a bold geometric street mural in a vintage leather jacket.',
    'Sharing a laugh on sunlit brownstone steps in effortless weekend knitwear.',
  ],
  'Fantasy & Cinema': [
    'Standing on an ivy-draped twilight balcony in an emerald silk ballgown.',
    'Perched on coastal basalt rocks at sunset in iridescent ocean-inspired couture.',
    'Surrounded by towering mahogany shelves in an ancient candlelit library.',
    'Under warm stage spotlights in a metallic gold ensemble during a retro disco set.',
    'Walking through a misty redwood forest with subtle ethereal wing silhouettes.',
    'Standing atop a stone parapet in brushed steel armor overlooking misty valleys.',
    'Framed by velvet drapery inside a dramatic gothic conservatory at midnight.',
    'Portrayed as a woodland sovereign with intricate braided hair and silver filigree.',
  ],
  'Seasonal Editions': [
    'Bundle up in shearling outerwear beside a snow-dusted alpine chalet.',
    'Wrapped in chunky fisherman knitwear on a quiet snow-covered pine trail.',
    'Relaxing by a crackling stone hearth in festive flannel loungewear.',
    'A playful studio portrait framed by warm metallic winter ornaments.',
    'Strolling through golden autumn maples holding a warm ceramic coffee cup.',
    'Picnicking on linen in a sunlit meadow of late-spring wildflowers.',
    'Sailing across calm coastal waters in classic linen resortwear and straw hat.',
    'Hosting a moody masquerade soirée in dramatic velvet and mask.',
  ],
  'Birthday Bash': [
    'Opening bespoke gift boxes surrounded by silk ribbon and balloons on crisp white linens.',
    'Getting camera-ready in a sequin cocktail dress in front of a warm vanity mirror.',
    'Holding a sculpted tiered birthday cake with lit sparkler candles in golden ambient light.',
    'Raising a champagne coupe at an intimate candlelit dinner table set with florals.',
    'Laughing mid-confetti shower beneath warm string lights on a festive rooftop terrace.',
    'Posing beside a towering metallic balloon arch in a chic celebration outfit.',
    'Blowing out wishes at a stylish bakery booth with espresso and pastel pastries.',
    'Stepping into a vintage town car at night for the birthday afterparty.',
  ],
  'Graduation Shoot': [
    'Standing proudly on historic stone campus steps in tailored academic regalia holding a diploma.',
    'Tossing a graduation cap high into bright blue sky beside classic brick university arches.',
    'Walking beneath sunlit oak-lined campus pathways with the gown draped effortlessly over one arm.',
    'Leaning against a grand carved wooden library doorway in celebration attire with honor cords.',
    'Sitting on manicured quad lawns surrounded by celebratory floral bouquets in golden hour light.',
    'Popping a celebratory champagne bottle on an open stadium overlook at sunset.',
    'A poised close-up portrait adjusting the mortarboard tassel with a confident smile.',
    'Toasting with family and friends outside a sunlit campus café after the ceremony.',
  ],
  'Christmas & Holidays': [
    'Posing beside a towering evergreen tree trimmed in warm white lights and glass ornaments.',
    'Sipping peppermint hot cocoa with whipped cream in a cozy knit sweater by a frosted window.',
    'Wrapping linen-ribboned gift boxes surrounded by pine sprigs and brass scissors on a wood table.',
    'Walking past twinkling holiday shop windows in a tailored wool coat and cashmere scarf.',
    'Raising a spiced mulled wine glass at a candlelit holiday dinner table dressed in cedar garland.',
    'Holding a lush eucalyptus and red berry wreath outside a historic snow-dusted front door.',
    'Reading beside a crackling stone fireplace beneath velvet stockings in glowing amber light.',
    'Arriving at a formal holiday soirée in deep emerald velvet under chandelier light.',
  ],
  "New Year's Eve": [
    'Pouring sparkling champagne down a crystal coupe tower beneath warm ballroom spotlights.',
    'Watching midnight fireworks erupt over a glittering skyline from a glass rooftop terrace.',
    'Stepping across a grand marble hotel lobby in metallic eveningwear before the countdown.',
    'Waving golden handheld sparklers outside on a city balcony in crisp winter night air.',
    'Dancing beneath a spinning mirrored disco ball amid cascading silver confetti.',
    'Adjusting statement earrings at a softly lit vanity mirror while getting ready for midnight.',
    'Toasting from a plush velvet lounge booth framed by candlelight and dark brass accents.',
    'Standing calmly beside floor-to-ceiling windows as first light breaks on New Year morning.',
  ],
  "Valentine's Day": [
    'An editorial studio portrait surrounded by lush deep red and blush garden roses.',
    'Sharing a candlelit bistro table set with linen, crystal stems, and soft evening shadows.',
    'Writing a handwritten note on cream stationery with a fountain pen and wax seal.',
    'Holding a crisp paper-wrapped bouquet while strolling down a sunlit neighborhood street.',
    'Unpacking a ribbon-tied box of artisan chocolates and macarons at a marble café table.',
    'Relaxing on a sunlit sofa in draped silk loungewear with soft morning window light.',
    'Toasting sparkling rosé at a romantic rooftop lounge during pink-hour twilight.',
    'Laughing inside a classic vintage theater lobby illuminated by warm marquee bulbs.',
  ],
  'Halloween Glam': [
    'Entering a candlelit masquerade ballroom holding a sculpted black filigree mask.',
    'Standing amid heirloom pumpkins and dry autumn vines in misty golden-hour light.',
    'Pausing inside a shadowy antique library lit only by tall dripping taper candles.',
    'Walking down a fog-kissed cobblestone alley carrying a warm brass lantern at dusk.',
    'Posing on mossy stone mansion steps wearing a dramatic sweeping dark velvet cape.',
    'Gazing into an ornate parlor mirror draped with sheer lace and soft smoky backlight.',
    'A moody high-contrast studio portrait with sculptural shadow play and dark glam styling.',
    'Warming hands beside a flickering backyard bonfire under a deep indigo autumn sky.',
  ],
  'Thanksgiving': [
    'Welcoming guests at an autumn-dressed dining table lined with amber tapers and dried wheat.',
    'Dusting flour over a freshly woven lattice pie crust in a warm sunlit kitchen.',
    'Holding a glass of spiced apple cider on a timber porch framed by copper maple leaves.',
    'Arranging ceramic serving bowls and linen napkins beside brass candlesticks before dinner.',
    'Strolling through a golden orchard at late afternoon wrapped in a chunky camel cardigan.',
    'Carrying a fresh centerpiece of eucalyptus, pears, and dahlias across a bright dining room.',
    'Laughing around a sunlit hearth with warm plaid throws and afternoon tea.',
    'Enjoying quiet twilight conversation beneath backyard bistro lights wrapped in a wool shawl.',
  ],
  'Wedding & Bridal': [
    'Getting ready beside tall arched windows in a flowing ivory silk robe under soft morning light.',
    'Holding a cascading white garden bouquet in a quiet sunlit conservatory before the ceremony.',
    'Walking slowly down a sunlit stone garden aisle framed by lush white floral installations.',
    'Letting a sheer cathedral veil catch the golden-hour breeze across an open vineyard terrace.',
    'Raising a crystal flute beside a glowing champagne tower during the evening reception.',
    'Standing beside a sculptural minimalist tiered cake dressed with pressed white blooms.',
    'Waving from the back of a classic cream convertible decorated with satin ribbons at dusk.',
    'Slow dancing beneath cascading canopy string lights in a romantic stone courtyard at night.',
  ],
  'Baby Shower': [
    'A serene sunlit studio portrait in draped cream linen highlighting a glowing silhouette.',
    'Seated beneath a soft white and eucalyptus garden arch during an airy afternoon brunch.',
    'Opening ribbon-tied keepsake gift boxes surrounded by soft neutral blooms on a linen sofa.',
    'Holding a delicate teacup at an outdoor terrace table styled with pastel macarons.',
    'Arranging tiny woven booties and a wooden rattle beside tall sheer-curtained nursery windows.',
    'Walking through a golden late-afternoon wildflower field in a flowing breezy dress.',
    'Laughing beside an organic cluster of matte pearl and champagne balloons in bright studio light.',
    'Pausing quietly in a modern wooden rocking chair drenched in soft afternoon window light.',
  ],
  'Prom & Gala': [
    'Pausing halfway down a sweeping carpeted grand staircase in dramatic floor-length formalwear.',
    'Stepping out of a polished black town car onto a warmly lit red-carpet venue entrance.',
    'Adjusting a delicate floral corsage or tailored lapel beside gilt-framed corridor mirrors.',
    'Posing together beneath towering crystal chandeliers in an ornate historic ballroom.',
    'Taking candid flash portraits inside a velvet-curtained evening photo booth.',
    'Standing at a glass rooftop railing overlooking the twilight skyline in tailored evening attire.',
    'Sharing a celebratory toast with sparkling mocktails at a crisp white-linen gala table.',
    'Grabbing late-night fries and milkshakes at a retro neon diner still dressed in formalwear.',
  ],
  'Bachelorette Weekend': [
    'Lounging beside a turquoise resort pool in crisp resortwear and retro oval sunglasses.',
    'Popping a celebratory bottle of bubbly on a sunlit oceanfront suite balcony.',
    'Gathering over a colorful rooftop brunch table set with fresh fruit and citrus mimosas.',
    'Sailing on the sunlit deck of a coastal yacht wrapped in breezy linen cover-ups.',
    'Unwinding during a bright spa morning in plush white robes with chilled cucumber water.',
    'Dressing up in front of a glowing hotel mirror surrounded by heels and clutch bags.',
    'Striding down a lively evening boulevard framed by warm neon marquee lights.',
    'Dancing on a glowing terrace lounge beneath warm string lights and glittering twilight skies.',
  ],
};

const artisticStyles = [
  'Anime',
  'Van Gogh',
  'Picasso',
  'Watercolor',
  'Pop Art',
  'Cyberpunk',
  'Steampunk',
  'Art Deco',
  'Surrealism',
];

const REQUIRED_SCENES = 8;

const outfitStyleOptions: { value: OutfitStyle; label: string; description: string }[] = [
  {
    value: 'keep_reference',
    label: 'Keep Reference Outfit',
    description: 'Preserve the exact outfit from the uploaded reference photo in every generated image.',
  },
  {
    value: 'one_new',
    label: 'Use One New Outfit for All Photos',
    description: 'Generate a new outfit based on your preferences or prompt, and keep that same outfit consistent across all generated photos.',
  },
  {
    value: 'different_each',
    label: 'Create a Different Outfit for Each Photo',
    description: 'Generate a unique outfit for each photo, allowing clothing styles, colors, and accessories to vary between images.',
  },
];

const App: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<ImageData | null>(null);
  const [scenes, setScenes] = useState<string>('');
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [outfitStyle, setOutfitStyle] = useState<OutfitStyle>('keep_reference');
  const [customOutfitPrompt, setCustomOutfitPrompt] = useState<string>('');
  const [lockedOutfitSpec, setLockedOutfitSpec] = useState<string | null>(null);
  const [activeShootOutfitStyle, setActiveShootOutfitStyle] = useState<OutfitStyle>('keep_reference');
  const [characterProfile, setCharacterProfile] = useState<string | null>(null);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [needsPaidKey, setNeedsPaidKey] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const [selectedImageForStyling, setSelectedImageForStyling] = useState<GeneratedImage | null>(null);
  const [isStyling, setIsStyling] = useState<boolean>(false);
  const [styleError, setStyleError] = useState<string | null>(null);

  const [showcaseFailed, setShowcaseFailed] = useState<Record<string, boolean>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const studioSectionRef = useRef<HTMLElement | null>(null);

  const selectedOutfitOption =
    outfitStyleOptions.find((opt) => opt.value === outfitStyle) || outfitStyleOptions[0];
  const activeShootOutfitLabel =
    outfitStyleOptions.find((opt) => opt.value === activeShootOutfitStyle)?.label || outfitStyleOptions[0].label;

  const sceneLines = scenes
    .trim()
    .split('\n')
    .filter((s) => s.trim() !== '');
  const sceneCount = scenes.trim() ? sceneLines.length : 0;

  const processFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please choose a valid PNG or JPG portrait image.');
      return;
    }
    setError(null);
    setNeedsPaidKey(false);
    setGeneratedImages([]);
    setCharacterProfile(null);
    setLockedOutfitSpec(null);
    try {
      const optimized = await optimizeImageFile(file);
      setOriginalImage({ file, base64: optimized.base64, mimeType: optimized.mimeType });
    } catch (err: any) {
      setError(err?.message || 'Failed to load image. Please try another file.');
      setOriginalImage(null);
    }
  }, []);

  const styleCloseTimerRef = useRef<number | null>(null);

  const handleImageChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (file) {
        await processFile(file);
      }
    },
    [processFile]
  );

  const handleDrop = useCallback(
    async (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      setIsDragging(false);
      const file = event.dataTransfer.files?.[0];
      if (file) {
        await processFile(file);
      }
    },
    [processFile]
  );

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  }, []);

  const handlePresetClick = (presetName: string) => {
    setActivePreset(presetName);
    setScenes(scenePresets[presetName].join('\n'));
    setError(null);
  };

  const handleScenesChange = (value: string) => {
    setScenes(value);
    if (activePreset) {
      setActivePreset(null);
    }
  };

  const handleOutfitStyleChange = (nextStyle: OutfitStyle) => {
    setOutfitStyle(nextStyle);
    setLockedOutfitSpec(null);
    setError(null);
  };

  const handleCustomOutfitChange = (value: string) => {
    setCustomOutfitPrompt(value);
    setLockedOutfitSpec(null);
  };

  const generateImages = useCallback(
    async (
      scenesToGenerate: { scene: string; id?: number; frameIndex?: number }[],
      existingProfile: string | null,
      existingOutfitSpec: string | null = null,
      allShootScenes: string[] = []
    ) => {
      if (!originalImage) return;

      let profile = existingProfile;
      let outfitSpec = existingOutfitSpec;

      try {
        if (!profile) {
          setLoadingMessage('Analyzing your reference portrait to lock facial geometry and style...');
          profile = await analyzeImage(originalImage.base64, originalImage.mimeType);
          setCharacterProfile(profile);
        }

        if (outfitStyle === 'one_new' && !outfitSpec) {
          setLoadingMessage(
            customOutfitPrompt.trim()
              ? 'Locking your custom outfit specification for all frames...'
              : 'Designing one consistent signature outfit for all frames...'
          );
          const referenceScenes =
            allShootScenes.length > 0 ? allShootScenes : scenesToGenerate.map((item) => item.scene);
          outfitSpec = await designConsistentOutfit(profile, customOutfitPrompt.trim(), referenceScenes);
          setLockedOutfitSpec(outfitSpec);
        }

        const totalScenes = allShootScenes.length > 0 ? allShootScenes.length : Math.max(scenesToGenerate.length, REQUIRED_SCENES);

        for (let i = 0; i < scenesToGenerate.length; i++) {
          const { scene, id, frameIndex } = scenesToGenerate[i];
          setLoadingMessage(`Shooting frame ${i + 1} of ${scenesToGenerate.length}: "${scene}"`);

          const result = await editImage(originalImage.base64, originalImage.mimeType, scene, profile, {
            outfitStyle,
            outfitSpec: outfitStyle === 'one_new' ? outfitSpec : null,
            sceneIndex: typeof frameIndex === 'number' ? frameIndex : i,
            totalScenes,
          });

          if (result) {
            const newImage = {
              scene,
              image: `data:${result.mimeType};base64,${result.image}`,
              id: id || Date.now() + i,
            };
            if (id) {
              setGeneratedImages((prev) => prev.map((img) => (img.id === id ? newImage : img)));
            } else {
              setGeneratedImages((prev) => [...prev, newImage]);
            }
          } else {
            throw new GeminiServiceError(`The model did not return an image for frame ${i + 1}: "${scene}".`);
          }
        }
      } catch (err: any) {
        setError(err.message || 'An unexpected error occurred. Please try again.');
        if (err instanceof GeminiServiceError && err.requiresPaidKey) {
          setNeedsPaidKey(true);
        }
      }
    },
    [originalImage, outfitStyle, customOutfitPrompt]
  );

  const handleSubmit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      if (!originalImage) {
        setError('Upload a reference portrait in Step 1 before starting your shoot.');
        return;
      }

      if (!scenes.trim()) {
        setError(`Enter exactly ${REQUIRED_SCENES} scenes, or select one of the curated lookbook presets.`);
        return;
      }

      const list = scenes
        .trim()
        .split('\n')
        .map((s) => s.trim())
        .filter((s) => s !== '');

      if (list.length !== REQUIRED_SCENES) {
        setError(
          `Prompt The Scene shoots exactly ${REQUIRED_SCENES} frames per story. You currently have ${list.length} line${list.length === 1 ? '' : 's'}.`
        );
        return;
      }

      setIsLoading(true);
      setError(null);
      setNeedsPaidKey(false);
      setGeneratedImages([]);
      setLockedOutfitSpec(null);
      setActiveShootOutfitStyle(outfitStyle);

      const scenesToGenerate = list.map((s, idx) => ({ scene: s, frameIndex: idx }));
      await generateImages(scenesToGenerate, null, null, list);

      setIsLoading(false);
      setLoadingMessage('');
    },
    [originalImage, scenes, outfitStyle, generateImages]
  );

  const handleRegenerate = useCallback(
    async (scene: string, id: number, frameIndex: number) => {
      if (!originalImage || !characterProfile) {
        setError('Cannot regenerate without an original portrait and identity profile.');
        return;
      }
      setIsLoading(true);
      setError(null);
      setNeedsPaidKey(false);
      setActiveShootOutfitStyle(outfitStyle);
      await generateImages(
        [{ scene, id, frameIndex }],
        characterProfile,
        outfitStyle === 'one_new' ? lockedOutfitSpec : null,
        generatedImages.map((img) => img.scene)
      );
      setIsLoading(false);
      setLoadingMessage('');
    },
    [originalImage, characterProfile, outfitStyle, lockedOutfitSpec, generatedImages, generateImages]
  );

  const handleOpenStyleModal = (image: GeneratedImage) => {
    setSelectedImageForStyling(image);
    setStyleError(null);
  };

  const handleCloseStyleModal = useCallback(() => {
    if (styleCloseTimerRef.current !== null) {
      window.clearTimeout(styleCloseTimerRef.current);
      styleCloseTimerRef.current = null;
    }
    setSelectedImageForStyling(null);
    setIsStyling(false);
  }, []);

  useEffect(() => {
    return () => {
      if (styleCloseTimerRef.current !== null) {
        window.clearTimeout(styleCloseTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!selectedImageForStyling) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCloseStyleModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedImageForStyling, handleCloseStyleModal]);

  const handleApplyStyle = useCallback(
    async (style: string) => {
      if (!selectedImageForStyling) return;

      if (styleCloseTimerRef.current !== null) {
        window.clearTimeout(styleCloseTimerRef.current);
        styleCloseTimerRef.current = null;
      }

      setIsStyling(true);
      setStyleError(null);

      try {
        const optimizedForStyle = await optimizeDataUrl(selectedImageForStyling.image, 1280, 0.92);
        const styledResult = await applyArtisticStyle(
          optimizedForStyle.base64,
          optimizedForStyle.mimeType,
          style
        );

        if (styledResult) {
          const updatedImage = {
            ...selectedImageForStyling,
            image: `data:${styledResult.mimeType};base64,${styledResult.image}`,
          };
          setGeneratedImages((prev) =>
            prev.map((img) => (img.id === selectedImageForStyling.id ? updatedImage : img))
          );
          setSelectedImageForStyling(updatedImage);
          styleCloseTimerRef.current = window.setTimeout(() => {
            styleCloseTimerRef.current = null;
            handleCloseStyleModal();
          }, 900);
        } else {
          setStyleError(`Failed to render the "${style}" finish. Please try another style.`);
        }
      } catch (err: any) {
        setStyleError(err.message || 'An unexpected error occurred while applying the style.');
      } finally {
        setIsStyling(false);
      }
    },
    [selectedImageForStyling, handleCloseStyleModal]
  );

  const scrollToStudio = useCallback(() => {
    studioSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => {
      if (!originalImage) {
        fileInputRef.current?.focus();
      }
    }, 350);
  }, [originalImage]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col">
      {/* --- Strict 3-Zone Top Bar --- */}
      <header className="sticky top-0 z-40 bg-zinc-950/90 backdrop-blur-md border-b border-zinc-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#top"
            className="font-display text-xl font-semibold tracking-tight text-zinc-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
          >
            Prompt The Scene
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400">
            <a
              href="#showcase"
              className="hover:text-zinc-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
            >
              Showcase
            </a>
            <a
              href="#studio"
              className="hover:text-zinc-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
            >
              Studio
            </a>
            <a
              href="#presets"
              className="hover:text-zinc-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
            >
              Presets
            </a>
            <a
              href="#gallery"
              className="hover:text-zinc-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
            >
              Lookbook
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={scrollToStudio}
            className="px-4 py-2 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
          >
            Start Shoot
          </button>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8">
        {/* --- Hero Editorial Split --- */}
        <section id="showcase" className="py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Column: Typographic Hierarchy & Dominant CTA */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="flex items-center gap-2 text-xs font-medium tracking-[0.02em] text-zinc-400">
                <span>Editorial Portrait Studio</span>
                <span aria-hidden="true">·</span>
                <span>Identity-Consistent AI</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-zinc-50 leading-[1.08] [text-wrap:balance]">
                Cast yourself in every frame. <span className="italic text-brand-500">Capture</span> the scene.
              </h1>

              <p className="text-base sm:text-lg text-zinc-400 leading-relaxed max-w-xl">
                Upload one clear reference portrait to build your visual identity profile. Write eight custom scenes or pick a curated lookbook, then render and restyle a cohesive editorial shoot.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={scrollToStudio}
                  className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
                >
                  <CameraApertureIcon className="w-4 h-4" />
                  <span>Open Portrait Studio</span>
                </button>
                <a
                  href="#presets"
                  className="px-4 py-3 text-sm font-medium text-zinc-300 hover:text-zinc-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-lg"
                >
                  Explore {Object.keys(scenePresets).length} Lookbooks →
                </a>
              </div>
            </div>

            {/* Right Column: Editorial Triptych Showcase */}
            <div className="lg:col-span-6 grid grid-cols-12 gap-4 items-stretch min-h-[340px]">
              {/* Primary Portrait Card */}
              <div className="col-span-7 relative rounded-2xl overflow-hidden border border-zinc-800 bg-[#121216]">
                {!showcaseFailed.hero ? (
                  <img
                    src={heroPortraitImg}
                    alt="Reference studio portrait in tailored black outerwear"
                    referrerPolicy="no-referrer"
                    onError={() => setShowcaseFailed((prev) => ({ ...prev, hero: true }))}
                    className="w-full h-full object-cover min-h-[320px]"
                  />
                ) : (
                  <div className="w-full h-full min-h-[320px] flex flex-col items-center justify-center bg-zinc-900 p-6 text-center">
                    <CameraApertureIcon className="w-8 h-8 text-zinc-500 mb-2" />
                    <span className="text-sm font-medium text-zinc-300">Reference Portrait</span>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-4">
                  <p className="font-mono text-[11px] text-zinc-300 tabular-nums">01 · Reference Input</p>
                  <p className="text-sm font-medium text-zinc-50 mt-0.5">Single Portrait Analysis</p>
                </div>
              </div>

              {/* Two Stacked Scene Output Previews */}
              <div className="col-span-5 flex flex-col gap-4">
                <div className="flex-1 relative rounded-2xl overflow-hidden border border-zinc-800 bg-[#121216]">
                  {!showcaseFailed.rooftop ? (
                    <img
                      src={sampleRooftopImg}
                      alt="Generated twilight rooftop editorial scene"
                      referrerPolicy="no-referrer"
                      onError={() => setShowcaseFailed((prev) => ({ ...prev, rooftop: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-zinc-900 p-4 text-xs text-zinc-400">
                      Rooftop Premiere
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3">
                    <p className="font-mono text-[11px] text-zinc-300 tabular-nums">02 · Skyline Twilight</p>
                  </div>
                </div>

                <div className="flex-1 relative rounded-2xl overflow-hidden border border-zinc-800 bg-[#121216]">
                  {!showcaseFailed.atelier ? (
                    <img
                      src={sampleAtelierImg}
                      alt="Generated sunlit Parisian cafe editorial scene"
                      referrerPolicy="no-referrer"
                      onError={() => setShowcaseFailed((prev) => ({ ...prev, atelier: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-zinc-900 p-4 text-xs text-zinc-400">
                      Parisian Morning
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3">
                    <p className="font-mono text-[11px] text-zinc-300 tabular-nums">03 · Parisian Café</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Full-Width 4-Column Studio Specification Row */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border-y border-zinc-800/80 divide-y lg:divide-y-0 lg:divide-x divide-zinc-800/80">
            <div className="py-5 pr-4">
              <p className="font-mono text-2xl font-medium text-zinc-50 tabular-nums">08 Frames</p>
              <p className="mt-1 text-xs text-zinc-400">Cohesive story sequence per shoot</p>
            </div>
            <div className="py-5 lg:px-6">
              <p className="font-mono text-2xl font-medium text-zinc-50 tabular-nums">
                {String(Object.keys(scenePresets).length).padStart(2, '0')} Lookbooks
              </p>
              <p className="mt-1 text-xs text-zinc-400">Ready-to-shoot editorial presets</p>
            </div>
            <div className="py-5 lg:px-6">
              <p className="font-mono text-2xl font-medium text-zinc-50 tabular-nums">09 Finishes</p>
              <p className="mt-1 text-xs text-zinc-400">Fine-art and cinema style transfers</p>
            </div>
            <div className="py-5 lg:pl-6">
              <p className="font-mono text-2xl font-medium text-zinc-50 tabular-nums">1:1 Studio</p>
              <p className="mt-1 text-xs text-zinc-400">Square high-resolution PNG export</p>
            </div>
          </div>
        </section>

        {/* --- Interactive Studio Workspace --- */}
        <section id="studio" ref={studioSectionRef} className="py-10">
          <div className="bg-[#121216] border border-zinc-800 rounded-2xl p-6 sm:p-8 lg:p-10">
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
                {/* Left Column: Reference Portrait Upload */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <h2 className="font-display text-2xl font-semibold text-zinc-50">
                      01. Reference Portrait
                    </h2>
                    {originalImage && (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-xs font-medium text-brand-400 hover:text-brand-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
                      >
                        Replace photo
                      </button>
                    )}
                  </div>

                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    className={`aspect-square w-full rounded-xl flex items-center justify-center overflow-hidden border transition-colors ${
                      isDragging
                        ? 'border-brand-500 bg-brand-950/30'
                        : originalImage
                        ? 'border-zinc-800 bg-zinc-900'
                        : 'border-dashed border-zinc-700 bg-zinc-900/70 hover:border-zinc-500'
                    }`}
                  >
                    {originalImage ? (
                      <img
                        src={originalImage.base64}
                        alt="Uploaded reference portrait"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="p-6 text-center space-y-3 max-w-xs">
                        <div className="w-12 h-12 mx-auto rounded-lg bg-zinc-800/80 border border-zinc-700 flex items-center justify-center text-zinc-300">
                          <UploadIcon className="w-6 h-6" />
                        </div>
                        <div className="text-sm text-zinc-300">
                          <label
                            htmlFor="file-upload"
                            className="cursor-pointer font-semibold text-brand-400 hover:text-brand-300 transition-colors focus-within:outline-none focus-within:underline"
                          >
                            <span>Choose a portrait</span>
                            <input
                              ref={fileInputRef}
                              id="file-upload"
                              name="file-upload"
                              type="file"
                              className="sr-only"
                              accept="image/png, image/jpeg"
                              onChange={handleImageChange}
                            />
                          </label>
                          <span className="text-zinc-400"> or drag and drop here</span>
                        </div>
                        <p className="text-xs text-zinc-500">
                          PNG or JPG up to 10MB · Clear front-facing lighting works best
                        </p>
                      </div>
                    )}
                    {originalImage && (
                      <input
                        ref={fileInputRef}
                        id="file-upload"
                        name="file-upload"
                        type="file"
                        className="sr-only"
                        accept="image/png, image/jpeg"
                        onChange={handleImageChange}
                      />
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs text-zinc-400 pt-1">
                    <span>
                      {originalImage
                        ? `Loaded: ${originalImage.file.name}`
                        : 'No portrait loaded yet'}
                    </span>
                    <div className="flex items-center gap-2 font-mono text-zinc-300">
                      {characterProfile && <span>Identity Locked</span>}
                      {characterProfile && lockedOutfitSpec && <span aria-hidden="true">·</span>}
                      {lockedOutfitSpec && <span>Outfit Locked</span>}
                    </div>
                  </div>
                </div>

                {/* Right Column: Eight-Scene Shot List & Presets */}
                <div id="presets" className="lg:col-span-7 space-y-5">
                  <div className="flex items-baseline justify-between gap-4">
                    <h2 className="font-display text-2xl font-semibold text-zinc-50">
                      02. Eight-Scene Shot List
                    </h2>
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        sceneCount === REQUIRED_SCENES
                          ? 'text-emerald-400'
                          : sceneCount > 0
                          ? 'text-zinc-300'
                          : 'text-zinc-500'
                      }`}
                    >
                      {sceneCount} / {REQUIRED_SCENES} scenes
                    </span>
                  </div>

                  <textarea
                    id="prompt"
                    rows={8}
                    value={scenes}
                    onChange={(e) => handleScenesChange(e.target.value)}
                    placeholder={`Enter ${REQUIRED_SCENES} scenes, one per line...\ne.g.\nSipping espresso at a sunlit Parisian marble table\nWalking across a downtown intersection in a tailored trench coat\nPosing on a twilight rooftop overlooking city lights`}
                    className="w-full p-4 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-100 placeholder-zinc-500 leading-relaxed focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-colors"
                  />

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-4">
                      <p className="text-xs font-medium text-zinc-400">
                        Curated Lookbook Presets
                      </p>
                      {scenes.trim().length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setScenes('');
                            setActivePreset(null);
                          }}
                          className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors whitespace-nowrap shrink-0"
                        >
                          Clear list
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {Object.keys(scenePresets).map((preset) => {
                        const isSelected = activePreset === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => handlePresetClick(preset)}
                            className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                              isSelected
                                ? 'bg-brand-600/20 border-brand-500 text-brand-300'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600 hover:text-zinc-50'
                            }`}
                          >
                            {preset}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* --- Outfit Style Selection --- */}
                  <div className="pt-5 border-t border-zinc-800/80 space-y-3">
                    <div className="flex items-baseline justify-between gap-4">
                      <label htmlFor="outfit-style" className="text-sm font-semibold text-zinc-100">
                        Outfit Style
                      </label>
                      <span className="text-xs text-zinc-500">Applied across all generated photos</span>
                    </div>

                    <div className="relative">
                      <select
                        id="outfit-style"
                        name="outfit-style"
                        value={outfitStyle}
                        onChange={(e) => handleOutfitStyleChange(e.target.value as OutfitStyle)}
                        disabled={isLoading}
                        className="w-full appearance-none pl-4 pr-10 py-3 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-xl text-sm font-medium text-zinc-100 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {outfitStyleOptions.map((option) => (
                          <option key={option.value} value={option.value} className="bg-zinc-900 text-zinc-100">
                            {option.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDownIcon className="w-4 h-4 text-zinc-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                    </div>

                    <p className="text-xs text-zinc-400 leading-relaxed">
                      {selectedOutfitOption.description}
                    </p>

                    {outfitStyle === 'one_new' && (
                      <div className="pt-1 space-y-2">
                        <label htmlFor="custom-outfit-prompt" className="block text-xs font-medium text-zinc-300">
                          New Outfit Preference <span className="text-zinc-500 font-normal">(optional)</span>
                        </label>
                        <input
                          id="custom-outfit-prompt"
                          type="text"
                          value={customOutfitPrompt}
                          onChange={(e) => handleCustomOutfitChange(e.target.value)}
                          disabled={isLoading}
                          placeholder="e.g., Tailored ivory linen suit, silk camisole, gold hoops, and tan leather loafers"
                          className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-colors disabled:opacity-50"
                        />
                        <p className="text-xs text-zinc-500">
                          Leave blank to have Prompt The Scene design one cohesive outfit matched to your scenes.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* --- Primary Action Bar --- */}
              <div className="mt-8 pt-6 border-t border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-xs text-zinc-400">
                  {originalImage
                    ? 'Ready to analyze your reference photo and render all eight editorial frames.'
                    : 'Upload a portrait on the left and load 8 scenes to begin.'}
                </p>

                <button
                  type="submit"
                  disabled={isLoading || !originalImage || !scenes.trim()}
                  className="w-full sm:w-auto inline-flex justify-center items-center gap-2.5 text-sm font-semibold py-3.5 px-7 rounded-xl text-white bg-brand-600 hover:bg-brand-700 transition-colors disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#121216]"
                >
                  <CameraApertureIcon className="w-4 h-4" />
                  <span>{isLoading ? 'Shooting Story...' : 'Shoot 8-Frame Story'}</span>
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* --- Loading State --- */}
        {isLoading && (
          <section aria-live="polite" className="pb-6">
            <div className="bg-[#121216] border border-zinc-800 rounded-2xl p-8 text-center">
              <div className="flex justify-center items-center">
                <div className="w-10 h-10 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
              </div>
              <p className="mt-4 text-sm font-medium text-zinc-100">{loadingMessage}</p>
              <p className="mt-1 text-xs text-zinc-400">
                Frames appear in your lookbook below as each shot finishes rendering.
              </p>
            </div>
          </section>
        )}

        {/* --- Error Display (Hairline Border, Explicit Icon + Label) --- */}
        {error && (
          <section role="alert" className="pb-6">
            <div
              className={`p-6 rounded-2xl border ${
                needsPaidKey
                  ? 'bg-amber-950/30 border-amber-500/40 text-amber-100'
                  : 'bg-red-950/30 border-red-500/40 text-red-100'
              }`}
            >
              <div className="flex items-start gap-4">
                <AlertIcon
                  className={`w-6 h-6 shrink-0 mt-0.5 ${
                    needsPaidKey ? 'text-amber-400' : 'text-red-400'
                  }`}
                />
                <div className="flex-1 space-y-2">
                  <h3 className="font-semibold text-base">
                    {needsPaidKey ? 'Paid API Key Required' : 'Unable to Complete Request'}
                  </h3>
                  <p className="text-sm text-zinc-300">{error}</p>

                  {needsPaidKey && (
                    <div className="mt-4 p-4 bg-zinc-900/90 rounded-xl text-sm border border-amber-500/25 space-y-2.5">
                      <p className="font-medium text-amber-200">
                        Unlock image generation in three steps:
                      </p>
                      <ol className="list-decimal list-inside space-y-1.5 text-xs text-zinc-300">
                        <li>
                          Open <strong className="text-zinc-100">Settings</strong> in the top-right workspace header.
                        </li>
                        <li>
                          Select <strong className="text-zinc-100">Secrets</strong> or{' '}
                          <strong className="text-zinc-100">API Keys</strong>.
                        </li>
                        <li>
                          Add a Google AI Studio <strong className="text-zinc-100">GEMINI_API_KEY</strong> with billing enabled for image generation.
                        </li>
                      </ol>
                      <p className="text-xs text-zinc-400">
                        Your key remains protected server-side. Once saved, click Shoot 8-Frame Story again.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* --- Results Lookbook Gallery --- */}
        <section id="gallery" className="py-8">
          {generatedImages.length > 0 ? (
            <div>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-zinc-800/80 mb-8">
                <div>
                  <p className="text-xs text-zinc-400">Generated Lookbook</p>
                  <h2 className="font-display text-3xl font-semibold text-zinc-50 mt-1">
                    Your Prompt The Scene Contact Sheet
                  </h2>
                </div>
                <div className="flex items-center gap-2 font-mono text-xs text-zinc-400 tabular-nums">
                  <span>{String(generatedImages.length).padStart(2, '0')} / 08 frames rendered</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-sans text-zinc-300">{activeShootOutfitLabel}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {generatedImages.map(({ scene, image, id }, index) => (
                  <article
                    key={id}
                    className="bg-[#121216] border border-zinc-800 rounded-2xl overflow-hidden flex flex-col group"
                  >
                    <div className="aspect-square w-full overflow-hidden bg-zinc-900">
                      <img
                        src={image}
                        alt={scene}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                    </div>
                    <div className="p-4 flex flex-col flex-1 gap-4">
                      <div className="flex-1 space-y-1.5">
                        <p className="font-mono text-[11px] text-zinc-500 tabular-nums">
                          Frame {String(index + 1).padStart(2, '0')}
                        </p>
                        <p className="text-sm text-zinc-200 leading-snug">{scene}</p>
                      </div>

                      <div className="pt-3 border-t border-zinc-800/80 flex items-center gap-2">
                        <a
                          href={image}
                          download={`prompt-the-scene-${scene.replace(/[^a-z0-9]+/gi, '_').slice(0, 24).toLowerCase()}.${image.startsWith('data:image/jpeg') ? 'jpg' : 'png'}`}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          <DownloadIcon className="w-3.5 h-3.5" />
                          <span>Save</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleRegenerate(scene, id, index)}
                          disabled={isLoading}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
                        >
                          <RegenerateIcon className="w-3.5 h-3.5" />
                          <span>Reshoot</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenStyleModal({ scene, image, id })}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          <PaintBrushIcon className="w-3.5 h-3.5" />
                          <span>Style</span>
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ) : (
            !isLoading && (
              <div className="border border-dashed border-zinc-800 rounded-2xl p-10 text-center">
                <p className="font-display text-xl text-zinc-200">Your contact sheet is empty</p>
                <p className="mt-2 text-sm text-zinc-400 max-w-md mx-auto">
                  Upload a portrait and shoot eight scenes above. Every rendered frame can be saved, reshot, or transformed into nine artistic finishes.
                </p>
              </div>
            )
          )}
        </section>
      </main>

      {/* --- Artistic Style Lightbox Modal --- */}
      {selectedImageForStyling && (
        <div
          className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={handleCloseStyleModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="style-modal-title"
        >
          <div
            className="bg-[#121216] border border-zinc-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col md:flex-row gap-6 p-6 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full md:w-1/2 relative aspect-square bg-zinc-900 rounded-xl overflow-hidden border border-zinc-800 shrink-0">
              <img
                src={selectedImageForStyling.image}
                alt={selectedImageForStyling.scene}
                className="w-full h-full object-cover"
              />
              {isStyling && (
                <div className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center">
                  <div className="w-9 h-9 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
                  <p className="mt-3 text-sm font-medium text-zinc-100">Rendering artistic finish...</p>
                </div>
              )}
            </div>

            <div className="flex-1 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-zinc-400">Studio Finish Transfer</p>
                    <h3 id="style-modal-title" className="font-display text-2xl font-semibold text-zinc-50 mt-0.5">
                      Apply an Artistic Style
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={handleCloseStyleModal}
                    aria-label="Close style studio"
                    className="p-2 text-zinc-400 hover:text-zinc-100 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg transition-colors"
                  >
                    <CloseIcon className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-sm text-zinc-400 mt-2">
                  Select a visual movement below to transform this frame while preserving composition and subject identity.
                </p>

                {styleError && (
                  <div className="mt-4 p-3 bg-red-950/40 border border-red-500/40 text-red-100 rounded-xl text-xs">
                    {styleError}
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-5">
                  {artisticStyles.map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => handleApplyStyle(style)}
                      disabled={isStyling}
                      className="px-3 py-2.5 text-center text-xs font-medium text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-brand-500/60 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-wait focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 whitespace-nowrap"
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-zinc-800/80 flex items-center justify-between gap-4">
                <p className="text-xs text-zinc-500 truncate">{selectedImageForStyling.scene}</p>
                <button
                  type="button"
                  onClick={handleCloseStyleModal}
                  className="px-4 py-2 text-xs font-medium text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <footer className="border-t border-zinc-800/80 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>Prompt The Scene Studio</p>
          <p>Identity-consistent editorial storytelling powered by Gemini</p>
        </div>
      </footer>
    </div>
  );
};

export default App;
