import { ImageSourcePropType } from 'react-native';

const LOCAL_PRODUCT_IMAGES: Record<string, ImageSourcePropType> = {
  'def_barrel_210l.jpg': require('../../assets/images/def_barrel_210l.jpg'),
  'def_bucket_20l.jpg': require('../../assets/images/def_bucket_20l.jpg'),
  'def_bulk_tanker.jpg': require('../../assets/images/def_bulk_tanker.jpg'),
  'def_cans_pack.jpg': require('../../assets/images/def_cans_pack.jpg'),
  'def_ibc_1000l.jpg': require('../../assets/images/def_ibc_1000l.jpg'),
};

export const getProductImageSource = (
  imageUrl: string | undefined,
  serverOrigin: string
): ImageSourcePropType | null => {
  if (!imageUrl || !imageUrl.trim()) return null;
  const trimmed = imageUrl.trim();

  // Match known local bundled product images directly (fast & reliable)
  const fileName = trimmed.split('/').pop()?.split('?')[0]?.toLowerCase();
  if (fileName && LOCAL_PRODUCT_IMAGES[fileName]) {
    return LOCAL_PRODUCT_IMAGES[fileName];
  }

  if (/^(https?:|data:|file:)/i.test(trimmed)) {
    return { uri: trimmed };
  }

  if (trimmed.startsWith('/')) {
    return { uri: `${serverOrigin}${trimmed}` };
  }

  return { uri: `${serverOrigin}/${trimmed}` };
};
