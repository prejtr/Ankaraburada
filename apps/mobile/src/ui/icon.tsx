import {
  Accessibility,
  Armchair,
  Ban,
  Baby,
  BadgeCheck,
  Bike,
  Blocks,
  Building2,
  Bus,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Compass,
  Dog,
  Droplet,
  Globe,
  Heart,
  Inbox,
  Landmark,
  LayoutGrid,
  MapPin,
  Moon,
  Navigation,
  PartyPopper,
  Phone,
  RefreshCw,
  Sandwich,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  SquareParking,
  Star,
  Tent,
  TentTree,
  Ticket,
  Toilet,
  Trees,
  TriangleAlert,
  Utensils,
  Waves,
  Wifi,
  X,
  Share2,
  ExternalLink,
  Info,
  MessageSquare,
  Eye,
  EyeOff,
  LogOut,
  Languages,
  FileText,
  Trash2,
  Pencil,
  Flag,
  User,
  Mail,
  type LucideIcon,
} from 'lucide-react-native';
import { useAppTheme, type SemanticColorName } from '@/theme';

/**
 * Uygulamada kullanılan ikonlar. Veritabanındaki `categories.icon` / `amenities.icon`
 * değerleri bu adlarla eşleşir. Bilinmeyen ad gelirse harita iğnesi gösterilir.
 */
const ICONS = {
  accessibility: Accessibility,
  armchair: Armchair,
  baby: Baby,
  'badge-check': BadgeCheck,
  bike: Bike,
  blocks: Blocks,
  'building-2': Building2,
  bus: Bus,
  'calendar-days': CalendarDays,
  check: Check,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  clock: Clock,
  coffee: Coffee,
  compass: Compass,
  dog: Dog,
  droplet: Droplet,
  globe: Globe,
  heart: Heart,
  inbox: Inbox,
  landmark: Landmark,
  'layout-grid': LayoutGrid,
  'map-pin': MapPin,
  moon: Moon,
  navigation: Navigation,
  'party-popper': PartyPopper,
  phone: Phone,
  'refresh-cw': RefreshCw,
  sandwich: Sandwich,
  search: Search,
  'shopping-bag': ShoppingBag,
  'sliders-horizontal': SlidersHorizontal,
  sparkles: Sparkles,
  'square-parking': SquareParking,
  star: Star,
  tent: Tent,
  'tent-tree': TentTree,
  ticket: Ticket,
  toilet: Toilet,
  trees: Trees,
  'triangle-alert': TriangleAlert,
  utensils: Utensils,
  waves: Waves,
  wifi: Wifi,
  'share-2': Share2,
  'external-link': ExternalLink,
  info: Info,
  'message-square': MessageSquare,
  eye: Eye,
  'eye-off': EyeOff,
  'log-out': LogOut,
  languages: Languages,
  'file-text': FileText,
  'trash-2': Trash2,
  pencil: Pencil,
  flag: Flag,
  ban: Ban,
  user: User,
  mail: Mail,
  x: X,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export function isIconName(name: string): name is IconName {
  return name in ICONS;
}

export interface IconProps {
  name: IconName | (string & {});
  size?: number;
  color?: string;
  tone?: SemanticColorName;
  strokeWidth?: number;
  fill?: string;
}

export function Icon({ name, size = 20, color, tone = 'text', strokeWidth = 2, fill }: IconProps) {
  const { colors } = useAppTheme();
  const Cmp = isIconName(name) ? ICONS[name] : MapPin;
  return (
    <Cmp
      size={size}
      color={color ?? colors[tone]}
      strokeWidth={strokeWidth}
      fill={fill ?? 'none'}
    />
  );
}
