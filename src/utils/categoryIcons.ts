import type { IconSvgElement } from '@hugeicons/react';
import {
  // Featured 32 (Core Vault + Legacy Aliases)
  ClapperboardIcon,
  Mortarboard02Icon,
  Compass01Icon,
  Briefcase02Icon,
  BookBookmark01Icon,
  SourceCodeIcon,
  Target02Icon,
  CheckmarkSquare01Icon,
  Calendar03Icon,
  Clock01Icon,
  FlashIcon,
  AnalyticsUpIcon,
  Idea01Icon,
  Wallet02Icon,
  AiBrain01Icon,
  IncognitoIcon,
  GameController02Icon,
  HeadphonesIcon,
  ComputerTerminal01Icon,
  SparklesIcon,
  Rocket01Icon,
  PaintBoardIcon,
  CpuIcon,
  Database01Icon,
  Globe02Icon,
  SecurityCheckIcon,
  FireIcon,
  Layers01Icon,
  ShoppingBag02Icon,
  FavouriteIcon,
  File02Icon,
  FolderOpenIcon,
  // Tech, Dev & AI
  CodeIcon,
  SourceCodeSquareIcon,
  CommandLineIcon,
  LaptopIcon,
  SmartPhone01Icon,
  Tablet01Icon,
  CloudIcon,
  CloudServerIcon,
  ServerStack01Icon,
  Wifi01Icon,
  BluetoothIcon,
  Bug01Icon,
  GitBranchIcon,
  GitCommitIcon,
  GitPullRequestIcon,
  GithubIcon,
  ApiIcon,
  WebhookIcon,
  BinaryCodeIcon,
  ChipIcon,
  Satellite01Icon,
  AiChipIcon,
  BotIcon,
  RoboticIcon,
  ArtificialIntelligence01Icon,
  // Media & Entertainment
  Film01Icon,
  FilmRoll01Icon,
  Video01Icon,
  Tv01Icon,
  YoutubeIcon,
  Camera01Icon,
  CameraVideoIcon,
  Image01Icon,
  Mic01Icon,
  Mic02Icon,
  PodcastIcon,
  RadioIcon,
  MusicNote01Icon,
  MusicNote03Icon,
  PlayCircleIcon,
  Playlist01Icon,
  MaskTheater01Icon,
  Ticket01Icon,
  GameController01Icon,
  // Work & Productivity
  Task01Icon,
  File01Icon,
  FileValidationIcon,
  Folder01Icon,
  FolderSecurityIcon,
  Bookmark02Icon,
  ClipboardIcon,
  ArchiveIcon,
  Download01Icon,
  Upload01Icon,
  Attachment01Icon,
  PinIcon,
  Flag01Icon,
  Settings01Icon,
  SlidersHorizontalIcon,
  FilterIcon,
  Search01Icon,
  Wrench01Icon,
  ToolsIcon,
  Link01Icon,
  Tag01Icon,
  StarIcon,
  ChampionIcon,
  Award01Icon,
  Medal01Icon,
  // Study, Books & Science
  BookOpen01Icon,
  Book02Icon,
  NotebookIcon,
  SchoolIcon,
  UniversityIcon,
  LibraryIcon,
  QuillWrite01Icon,
  TranslateIcon,
  News01Icon,
  NewspaperIcon,
  MicroscopeIcon,
  Atom01Icon,
  Dna01Icon,
  TestTube01Icon,
  Telescope01Icon,
  BulbIcon,
  // Finance & Commerce
  BankIcon,
  CreditCardIcon,
  Money01Icon,
  MoneyBag01Icon,
  Coins01Icon,
  BitcoinIcon,
  BitcoinCircleIcon,
  ChartBarLineIcon,
  ChartIncreaseIcon,
  PieChartIcon,
  Invoice01Icon,
  Calculator01Icon,
  PiggyBankIcon,
  ShoppingCart01Icon,
  Store01Icon,
  GiftIcon,
  // Design & Creative
  BrushIcon,
  PenTool01Icon,
  PencilEdit01Icon,
  CropIcon,
  FigmaIcon,
  MagicWand01Icon,
  ColorPickerIcon,
  ColorsIcon,
  CubeIcon,
  GridViewIcon,
  Layout01Icon,
  CrownIcon,
  Diamond01Icon,
  GemIcon,
  // Security & Privacy
  LockKeyIcon,
  SquareLock02Icon,
  Key01Icon,
  Key02Icon,
  Shield01Icon,
  ShieldKeyIcon,
  FingerprintScanIcon,
  QrCodeIcon,
  BarcodeScanIcon,
  AnonymousIcon,
  EyeIcon,
  ViewOffIcon,
  Alert01Icon,
  InformationCircleIcon,
  HelpCircleIcon,
  CheckmarkCircle01Icon,
  UnavailableIcon,
  // Social, Food, Health & Lifestyle
  UserGroupIcon,
  UserMultipleIcon,
  Message01Icon,
  Chatting01Icon,
  Mail01Icon,
  MailOpen01Icon,
  Notification01Icon,
  Megaphone01Icon,
  Share01Icon,
  RssIcon,
  Home01Icon,
  Building01Icon,
  Coffee01Icon,
  Pizza01Icon,
  Restaurant01Icon,
  ChefHatIcon,
  DrinkIcon,
  Apple01Icon,
  OrganicFoodIcon,
  Dumbbell01Icon,
  WorkoutRunIcon,
  Yoga01Icon,
  Basketball01Icon,
  FootballIcon,
  TennisBallIcon,
  HealthIcon,
  HeartCheckIcon,
  Stethoscope02Icon,
  FirstAidKitIcon,
  CatIcon,
  Baby01Icon,
  Shirt01Icon,
  Watch01Icon,
  GlassesIcon,
  Backpack01Icon,
  Sofa01Icon,
  Lamp01Icon,
  BedIcon,
  // Travel, Mobility & Nature
  Airplane01Icon,
  AirplaneTakeOff01Icon,
  Car01Icon,
  BicycleIcon,
  Bus01Icon,
  Train01Icon,
  ShipIcon,
  MapPinIcon,
  Location01Icon,
  EarthIcon,
  Hotel01Icon,
  Hospital01Icon,
  Sun01Icon,
  Moon01Icon,
  CloudRainIcon,
  Leaf01Icon,
  Tree01Icon,
  FlowerIcon,
  MountainIcon,
  BeachIcon,
  CampfireIcon,
  TentIcon,
  UmbrellaIcon,
} from '@hugeicons/core-free-icons';

export type CategoryIconGroup =
  | 'all'
  | 'tech'
  | 'media'
  | 'work'
  | 'study'
  | 'finance'
  | 'creative'
  | 'security'
  | 'lifestyle'
  | 'travel';

export interface CategoryIconEntry {
  id: string;
  label: string;
  group: Exclude<CategoryIconGroup, 'all'>;
  keywords: string[];
  featured?: boolean;
  icon: IconSvgElement;
}

export const CATEGORY_ICON_GROUPS: ReadonlyArray<{
  id: CategoryIconGroup;
  label: string;
}> = [
  { id: 'all', label: 'All' },
  { id: 'tech', label: 'Tech & AI' },
  { id: 'media', label: 'Media' },
  { id: 'work', label: 'Work' },
  { id: 'study', label: 'Study' },
  { id: 'finance', label: 'Finance' },
  { id: 'creative', label: 'Creative' },
  { id: 'security', label: 'Security' },
  { id: 'lifestyle', label: 'Lifestyle' },
  { id: 'travel', label: 'Travel' },
];

export const CATEGORY_ICONS: ReadonlyArray<CategoryIconEntry> = [
  // =========================================================================
  // 32 FEATURED PRIMARY HUGEICONS (Shown immediately in Create Category modal)
  // =========================================================================
  { id: 'clapperboard', label: 'Entertainment', group: 'media', keywords: ['movie', 'cinema', 'film', 'entertainment', 'video', 'streaming'], featured: true, icon: ClapperboardIcon },
  { id: 'graduation-cap', label: 'Study', group: 'study', keywords: ['study', 'education', 'college', 'school', 'learning', 'course'], featured: true, icon: Mortarboard02Icon },
  { id: 'compass', label: 'Explore', group: 'travel', keywords: ['explore', 'discover', 'navigation', 'information', 'guide', 'browse'], featured: true, icon: Compass01Icon },
  { id: 'briefcase', label: 'Work', group: 'work', keywords: ['work', 'job', 'career', 'office', 'business', 'portfolio'], featured: true, icon: Briefcase02Icon },
  { id: 'bookmark', label: 'Reading', group: 'study', keywords: ['reading', 'bookmark', 'articles', 'saved', 'library', 'read'], featured: true, icon: BookBookmark01Icon },
  { id: 'code', label: 'Development', group: 'tech', keywords: ['code', 'development', 'dev', 'programming', 'software', 'coding'], featured: true, icon: SourceCodeIcon },
  { id: 'target', label: 'Goals', group: 'work', keywords: ['target', 'goals', 'focus', 'okr', 'milestone', 'aim'], featured: true, icon: Target02Icon },
  { id: 'check-square', label: 'Tasks', group: 'work', keywords: ['tasks', 'todo', 'checklist', 'done', 'productivity', 'kanban'], featured: true, icon: CheckmarkSquare01Icon },
  { id: 'calendar', label: 'Calendar', group: 'work', keywords: ['calendar', 'schedule', 'events', 'dates', 'planner', 'meetings'], featured: true, icon: Calendar03Icon },
  { id: 'clock', label: 'Recent', group: 'work', keywords: ['clock', 'time', 'watch', 'timer', 'history', 'recent'], featured: true, icon: Clock01Icon },
  { id: 'zap', label: 'Quick', group: 'work', keywords: ['zap', 'fast', 'quick', 'lightning', 'energy', 'shortcuts'], featured: true, icon: FlashIcon },
  { id: 'trending-up', label: 'Analytics', group: 'finance', keywords: ['analytics', 'trending', 'growth', 'stocks', 'metrics', 'chart'], featured: true, icon: AnalyticsUpIcon },
  { id: 'lightbulb', label: 'Ideas', group: 'creative', keywords: ['ideas', 'lightbulb', 'inspiration', 'brainstorm', 'notes', 'creative'], featured: true, icon: Idea01Icon },
  { id: 'wallet', label: 'Finance', group: 'finance', keywords: ['wallet', 'finance', 'money', 'budget', 'banking', 'bills'], featured: true, icon: Wallet02Icon },
  { id: 'ai', label: 'AI & ML', group: 'tech', keywords: ['ai', 'brain', 'llm', 'gpt', 'machine learning', 'neural', 'smart'], featured: true, icon: AiBrain01Icon },
  { id: '18+', label: 'Private / 18+', group: 'security', keywords: ['18+', 'adult', 'private', 'incognito', 'secret', 'hidden', 'nsfw'], featured: true, icon: IncognitoIcon },
  { id: 'gaming', label: 'Gaming', group: 'media', keywords: ['gaming', 'games', 'controller', 'esports', 'console', 'play'], featured: true, icon: GameController02Icon },
  { id: 'headphones', label: 'Audio', group: 'media', keywords: ['headphones', 'music', 'audio', 'songs', 'beats', 'listening'], featured: true, icon: HeadphonesIcon },
  { id: 'terminal', label: 'Terminal', group: 'tech', keywords: ['terminal', 'cli', 'shell', 'bash', 'console', 'devops'], featured: true, icon: ComputerTerminal01Icon },
  { id: 'sparkles', label: 'Featured', group: 'creative', keywords: ['sparkles', 'magic', 'awesome', 'curated', 'ai', 'highlights'], featured: true, icon: SparklesIcon },
  { id: 'rocket', label: 'Startup', group: 'work', keywords: ['rocket', 'launch', 'startup', 'projects', 'space', 'growth'], featured: true, icon: Rocket01Icon },
  { id: 'palette', label: 'Design', group: 'creative', keywords: ['palette', 'design', 'art', 'ui', 'ux', 'colors', 'graphics'], featured: true, icon: PaintBoardIcon },
  { id: 'tech', label: 'Hardware', group: 'tech', keywords: ['tech', 'cpu', 'hardware', 'processor', 'computer', 'electronics'], featured: true, icon: CpuIcon },
  { id: 'database', label: 'Database', group: 'tech', keywords: ['database', 'sql', 'storage', 'data', 'backend', 'db'], featured: true, icon: Database01Icon },
  { id: 'globe', label: 'Web', group: 'tech', keywords: ['globe', 'web', 'internet', 'world', 'sites', 'browser'], featured: true, icon: Globe02Icon },
  { id: 'shield', label: 'Security', group: 'security', keywords: ['shield', 'security', 'safe', 'protect', 'privacy', 'vault'], featured: true, icon: SecurityCheckIcon },
  { id: 'flame', label: 'Trending', group: 'lifestyle', keywords: ['flame', 'fire', 'hot', 'trending', 'popular', 'streak'], featured: true, icon: FireIcon },
  { id: 'layers', label: 'Resources', group: 'creative', keywords: ['layers', 'stack', 'resources', 'templates', 'assets', 'kit'], featured: true, icon: Layers01Icon },
  { id: 'shopping', label: 'Shopping', group: 'finance', keywords: ['shopping', 'store', 'deals', 'wishlist', 'ecommerce', 'buy'], featured: true, icon: ShoppingBag02Icon },
  { id: 'heart', label: 'Favorites', group: 'lifestyle', keywords: ['heart', 'love', 'favorites', 'liked', 'wellness', 'saved'], featured: true, icon: FavouriteIcon },
  { id: 'documentation', label: 'Docs', group: 'study', keywords: ['documentation', 'docs', 'reference', 'manual', 'specs', 'files'], featured: true, icon: File02Icon },
  { id: 'folder', label: 'Folder', group: 'work', keywords: ['folder', 'collection', 'directory', 'general', 'misc', 'vault'], featured: true, icon: FolderOpenIcon },

  // =========================================================================
  // TECH, DEV & AI
  // =========================================================================
  { id: 'code-brackets', label: 'Code Snippet', group: 'tech', keywords: ['code', 'syntax', 'snippet', 'script', 'html'], icon: CodeIcon },
  { id: 'code-square', label: 'Code Box', group: 'tech', keywords: ['code', 'ide', 'editor', 'box', 'sandbox'], icon: SourceCodeSquareIcon },
  { id: 'command-line', label: 'Command', group: 'tech', keywords: ['command', 'prompt', 'cli', 'terminal', 'script'], icon: CommandLineIcon },
  { id: 'laptop', label: 'Laptop', group: 'tech', keywords: ['laptop', 'macbook', 'computer', 'pc', 'workspace'], icon: LaptopIcon },
  { id: 'smartphone', label: 'Mobile', group: 'tech', keywords: ['phone', 'mobile', 'ios', 'android', 'app'], icon: SmartPhone01Icon },
  { id: 'tablet', label: 'Tablet', group: 'tech', keywords: ['tablet', 'ipad', 'device', 'screen'], icon: Tablet01Icon },
  { id: 'cloud', label: 'Cloud', group: 'tech', keywords: ['cloud', 'aws', 'gcp', 'hosting', 'saas', 'drive'], icon: CloudIcon },
  { id: 'cloud-server', label: 'Cloud Server', group: 'tech', keywords: ['server', 'cloud', 'deploy', 'infra', 'vps'], icon: CloudServerIcon },
  { id: 'server', label: 'Servers', group: 'tech', keywords: ['server', 'rack', 'homelab', 'network', 'backend'], icon: ServerStack01Icon },
  { id: 'wifi', label: 'Wi-Fi', group: 'tech', keywords: ['wifi', 'network', 'internet', 'wireless', 'router'], icon: Wifi01Icon },
  { id: 'bluetooth', label: 'Bluetooth', group: 'tech', keywords: ['bluetooth', 'wireless', 'devices', 'audio'], icon: BluetoothIcon },
  { id: 'bug', label: 'Debugging', group: 'tech', keywords: ['bug', 'debug', 'issues', 'qa', 'testing', 'fix'], icon: Bug01Icon },
  { id: 'git-branch', label: 'Git Branch', group: 'tech', keywords: ['git', 'branch', 'version', 'repo', 'workflow'], icon: GitBranchIcon },
  { id: 'git-commit', label: 'Git Commit', group: 'tech', keywords: ['git', 'commit', 'changelog', 'history'], icon: GitCommitIcon },
  { id: 'git-pr', label: 'Pull Request', group: 'tech', keywords: ['git', 'pr', 'merge', 'review', 'code review'], icon: GitPullRequestIcon },
  { id: 'github', label: 'GitHub', group: 'tech', keywords: ['github', 'open source', 'oss', 'repositories', 'git'], icon: GithubIcon },
  { id: 'api', label: 'API', group: 'tech', keywords: ['api', 'rest', 'graphql', 'endpoints', 'sdk', 'docs'], icon: ApiIcon },
  { id: 'webhook', label: 'Webhook', group: 'tech', keywords: ['webhook', 'automation', 'hooks', 'events', 'zapier'], icon: WebhookIcon },
  { id: 'binary', label: 'Binary', group: 'tech', keywords: ['binary', 'algorithms', 'cs', 'low level', 'data'], icon: BinaryCodeIcon },
  { id: 'chip', label: 'Microchip', group: 'tech', keywords: ['chip', 'silicon', 'iot', 'embedded', 'arduino'], icon: ChipIcon },
  { id: 'satellite', label: 'Satellite', group: 'tech', keywords: ['satellite', 'signal', 'space', 'gps', 'telecom'], icon: Satellite01Icon },
  { id: 'ai-chip', label: 'AI Hardware', group: 'tech', keywords: ['ai', 'gpu', 'npu', 'chip', 'compute', 'inference'], icon: AiChipIcon },
  { id: 'bot', label: 'Bot', group: 'tech', keywords: ['bot', 'chatbot', 'assistant', 'automation', 'ai'], icon: BotIcon },
  { id: 'robot', label: 'Robotics', group: 'tech', keywords: ['robot', 'robotics', 'agent', 'ai', 'automation'], icon: RoboticIcon },
  { id: 'ai-network', label: 'AI Agents', group: 'tech', keywords: ['ai', 'agents', 'artificial intelligence', 'models'], icon: ArtificialIntelligence01Icon },

  // =========================================================================
  // MEDIA & ENTERTAINMENT
  // =========================================================================
  { id: 'film', label: 'Movies', group: 'media', keywords: ['film', 'movies', 'cinema', 'watchlist', 'imdb'], icon: Film01Icon },
  { id: 'film-roll', label: 'Film Reel', group: 'media', keywords: ['film', 'cinema', 'analog', 'reel', 'classic'], icon: FilmRoll01Icon },
  { id: 'video', label: 'Video', group: 'media', keywords: ['video', 'clips', 'editing', 'vimeo', 'reels'], icon: Video01Icon },
  { id: 'tv', label: 'TV Shows', group: 'media', keywords: ['tv', 'series', 'shows', 'netflix', 'anime', 'watch'], icon: Tv01Icon },
  { id: 'youtube', label: 'YouTube', group: 'media', keywords: ['youtube', 'channels', 'creators', 'videos', 'stream'], icon: YoutubeIcon },
  { id: 'camera', label: 'Photography', group: 'media', keywords: ['camera', 'photo', 'photography', 'gallery', 'shots'], icon: Camera01Icon },
  { id: 'camera-video', label: 'Filmmaking', group: 'media', keywords: ['camcorder', 'filmmaking', 'record', 'production'], icon: CameraVideoIcon },
  { id: 'image', label: 'Wallpapers', group: 'media', keywords: ['image', 'pictures', 'wallpapers', 'stock', 'photos'], icon: Image01Icon },
  { id: 'mic', label: 'Microphone', group: 'media', keywords: ['mic', 'voice', 'recording', 'karaoke', 'studio'], icon: Mic01Icon },
  { id: 'mic-studio', label: 'Voiceover', group: 'media', keywords: ['studio', 'mic', 'broadcast', 'audio'], icon: Mic02Icon },
  { id: 'podcast', label: 'Podcasts', group: 'media', keywords: ['podcast', 'episodes', 'radio', 'talk', 'audio'], icon: PodcastIcon },
  { id: 'radio', label: 'Radio', group: 'media', keywords: ['radio', 'live', 'fm', 'stations', 'lofi'], icon: RadioIcon },
  { id: 'music', label: 'Music', group: 'media', keywords: ['music', 'spotify', 'songs', 'tracks', 'albums'], icon: MusicNote01Icon },
  { id: 'music-notes', label: 'Concerts', group: 'media', keywords: ['music', 'melody', 'playlists', 'concerts'], icon: MusicNote03Icon },
  { id: 'play-circle', label: 'Streaming', group: 'media', keywords: ['play', 'stream', 'watch', 'media', 'player'], icon: PlayCircleIcon },
  { id: 'playlist', label: 'Playlists', group: 'media', keywords: ['playlist', 'queue', 'mix', 'music', 'video'], icon: Playlist01Icon },
  { id: 'theater', label: 'Drama & Arts', group: 'media', keywords: ['theater', 'drama', 'acting', 'comedy', 'stage'], icon: MaskTheater01Icon },
  { id: 'ticket', label: 'Tickets', group: 'media', keywords: ['ticket', 'events', 'concerts', 'movies', 'passes'], icon: Ticket01Icon },
  { id: 'arcade', label: 'Arcade', group: 'media', keywords: ['arcade', 'retro', 'gaming', 'gamepad', 'steam'], icon: GameController01Icon },

  // =========================================================================
  // WORK & PRODUCTIVITY
  // =========================================================================
  { id: 'task', label: 'Action Items', group: 'work', keywords: ['task', 'sprint', 'agile', 'jira', 'linear'], icon: Task01Icon },
  { id: 'file', label: 'Documents', group: 'work', keywords: ['file', 'document', 'pdf', 'paper', 'sheet'], icon: File01Icon },
  { id: 'file-check', label: 'Verified Docs', group: 'work', keywords: ['approved', 'verified', 'contract', 'signed'], icon: FileValidationIcon },
  { id: 'folder-closed', label: 'Directory', group: 'work', keywords: ['folder', 'files', 'organizer', 'cabinet'], icon: Folder01Icon },
  { id: 'folder-lock', label: 'Private Folder', group: 'work', keywords: ['folder', 'locked', 'secure', 'confidential'], icon: FolderSecurityIcon },
  { id: 'bookmark-simple', label: 'Bookmarks', group: 'work', keywords: ['bookmark', 'saved', 'pin', 'favorites'], icon: Bookmark02Icon },
  { id: 'clipboard', label: 'Clipboard', group: 'work', keywords: ['clipboard', 'paste', 'notes', 'templates', 'forms'], icon: ClipboardIcon },
  { id: 'archive', label: 'Archive', group: 'work', keywords: ['archive', 'box', 'old', 'backup', 'storage'], icon: ArchiveIcon },
  { id: 'download', label: 'Downloads', group: 'work', keywords: ['download', 'installers', 'software', 'files'], icon: Download01Icon },
  { id: 'upload', label: 'Uploads', group: 'work', keywords: ['upload', 'publish', 'share', 'cloud'], icon: Upload01Icon },
  { id: 'attachment', label: 'Attachments', group: 'work', keywords: ['attachment', 'paperclip', 'files', 'links'], icon: Attachment01Icon },
  { id: 'pin', label: 'Pinned', group: 'work', keywords: ['pin', 'sticky', 'important', 'top'], icon: PinIcon },
  { id: 'flag', label: 'Milestones', group: 'work', keywords: ['flag', 'priority', 'checkpoint', 'report'], icon: Flag01Icon },
  { id: 'settings', label: 'Settings', group: 'work', keywords: ['settings', 'config', 'gear', 'preferences', 'admin'], icon: Settings01Icon },
  { id: 'sliders', label: 'Controls', group: 'work', keywords: ['sliders', 'tune', 'preferences', 'filters'], icon: SlidersHorizontalIcon },
  { id: 'filter', label: 'Filters', group: 'work', keywords: ['filter', 'sort', 'funnel', 'pipeline'], icon: FilterIcon },
  { id: 'search', label: 'Research', group: 'work', keywords: ['search', 'research', 'lookup', 'find', 'seo'], icon: Search01Icon },
  { id: 'wrench', label: 'Utilities', group: 'work', keywords: ['wrench', 'tools', 'fix', 'utilities', 'maintenance'], icon: Wrench01Icon },
  { id: 'tools', label: 'Toolbox', group: 'work', keywords: ['tools', 'toolkit', 'craft', 'builders', 'utilities'], icon: ToolsIcon },
  { id: 'link', label: 'Links', group: 'work', keywords: ['link', 'url', 'chain', 'bookmarks', 'web'], icon: Link01Icon },
  { id: 'tag', label: 'Tags', group: 'work', keywords: ['tag', 'label', 'price', 'category', 'deals'], icon: Tag01Icon },
  { id: 'star', label: 'Top Picks', group: 'work', keywords: ['star', 'top', 'best', 'featured', 'starred'], icon: StarIcon },
  { id: 'trophy', label: 'Achievements', group: 'work', keywords: ['trophy', 'winner', 'awards', 'goals', 'success'], icon: ChampionIcon },
  { id: 'award', label: 'Certificates', group: 'work', keywords: ['award', 'certificate', 'badge', 'honor'], icon: Award01Icon },
  { id: 'medal', label: 'Rankings', group: 'work', keywords: ['medal', 'rank', 'first', 'leaderboard'], icon: Medal01Icon },

  // =========================================================================
  // STUDY, BOOKS & SCIENCE
  // =========================================================================
  { id: 'book-open', label: 'Textbooks', group: 'study', keywords: ['book', 'study', 'read', 'open', 'wiki', 'guide'], icon: BookOpen01Icon },
  { id: 'book', label: 'Books', group: 'study', keywords: ['books', 'novels', 'ebooks', 'kindle', 'pdf'], icon: Book02Icon },
  { id: 'notebook', label: 'Notebooks', group: 'study', keywords: ['notebook', 'journal', 'notes', 'notion', 'obsidian'], icon: NotebookIcon },
  { id: 'school', label: 'School', group: 'study', keywords: ['school', 'classes', 'homework', 'academy'], icon: SchoolIcon },
  { id: 'university', label: 'University', group: 'study', keywords: ['university', 'campus', 'degree', 'lectures', 'mit'], icon: UniversityIcon },
  { id: 'library', label: 'Library', group: 'study', keywords: ['library', 'archive', 'bookshelf', 'knowledge'], icon: LibraryIcon },
  { id: 'quill', label: 'Writing', group: 'study', keywords: ['writing', 'blog', 'essays', 'author', 'copywriting'], icon: QuillWrite01Icon },
  { id: 'translate', label: 'Languages', group: 'study', keywords: ['translate', 'language', 'dictionary', 'grammar', 'duolingo'], icon: TranslateIcon },
  { id: 'news', label: 'News', group: 'study', keywords: ['news', 'articles', 'headlines', 'tech news', 'feed'], icon: News01Icon },
  { id: 'newspaper', label: 'Press', group: 'study', keywords: ['newspaper', 'journalism', 'magazine', 'press'], icon: NewspaperIcon },
  { id: 'microscope', label: 'Biology', group: 'study', keywords: ['microscope', 'science', 'lab', 'research', 'biology'], icon: MicroscopeIcon },
  { id: 'atom', label: 'Physics', group: 'study', keywords: ['atom', 'physics', 'react', 'science', 'quantum'], icon: Atom01Icon },
  { id: 'dna', label: 'Genetics', group: 'study', keywords: ['dna', 'biotech', 'science', 'medicine', 'health'], icon: Dna01Icon },
  { id: 'test-tube', label: 'Chemistry', group: 'study', keywords: ['chemistry', 'experiments', 'lab', 'beta', 'test'], icon: TestTube01Icon },
  { id: 'telescope', label: 'Astronomy', group: 'study', keywords: ['telescope', 'space', 'astronomy', 'stars', 'cosmos'], icon: Telescope01Icon },
  { id: 'bulb', label: 'Tips', group: 'study', keywords: ['bulb', 'tips', 'tricks', 'hacks', 'cheatsheet'], icon: BulbIcon },

  // =========================================================================
  // FINANCE & COMMERCE
  // =========================================================================
  { id: 'bank', label: 'Banking', group: 'finance', keywords: ['bank', 'banking', 'accounts', 'finance', 'government'], icon: BankIcon },
  { id: 'credit-card', label: 'Cards & Pay', group: 'finance', keywords: ['credit card', 'payments', 'stripe', 'billing', 'subscriptions'], icon: CreditCardIcon },
  { id: 'money', label: 'Cash & Income', group: 'finance', keywords: ['money', 'cash', 'salary', 'income', 'earnings'], icon: Money01Icon },
  { id: 'money-bag', label: 'Investments', group: 'finance', keywords: ['money', 'wealth', 'investing', 'funds', 'portfolio'], icon: MoneyBag01Icon },
  { id: 'coins', label: 'Savings', group: 'finance', keywords: ['coins', 'savings', 'currency', 'rewards'], icon: Coins01Icon },
  { id: 'bitcoin', label: 'Bitcoin', group: 'finance', keywords: ['bitcoin', 'btc', 'crypto', 'web3', 'blockchain'], icon: BitcoinIcon },
  { id: 'crypto', label: 'Crypto', group: 'finance', keywords: ['crypto', 'defi', 'tokens', 'exchange', 'web3'], icon: BitcoinCircleIcon },
  { id: 'chart-bar', label: 'Reports', group: 'finance', keywords: ['bar chart', 'reports', 'kpi', 'revenue', 'stats'], icon: ChartBarLineIcon },
  { id: 'chart-growth', label: 'Stocks', group: 'finance', keywords: ['stocks', 'trading', 'market', 'investing', 'graph'], icon: ChartIncreaseIcon },
  { id: 'pie-chart', label: 'Budget', group: 'finance', keywords: ['pie chart', 'budget', 'allocation', 'expenses'], icon: PieChartIcon },
  { id: 'invoice', label: 'Invoices', group: 'finance', keywords: ['invoice', 'receipt', 'tax', 'accounting', 'bills'], icon: Invoice01Icon },
  { id: 'calculator', label: 'Calculator', group: 'finance', keywords: ['calculator', 'math', 'tax', 'estimator', 'finance'], icon: Calculator01Icon },
  { id: 'piggy-bank', label: 'Piggy Bank', group: 'finance', keywords: ['piggy bank', 'savings', 'retirement', 'goals'], icon: PiggyBankIcon },
  { id: 'shopping-cart', label: 'Cart', group: 'finance', keywords: ['cart', 'checkout', 'amazon', 'shopping', 'orders'], icon: ShoppingCart01Icon },
  { id: 'store', label: 'Marketplace', group: 'finance', keywords: ['store', 'shop', 'marketplace', 'retail', 'brands'], icon: Store01Icon },
  { id: 'gift', label: 'Gifts', group: 'finance', keywords: ['gift', 'wishlist', 'birthday', 'presents', 'perks'], icon: GiftIcon },

  // =========================================================================
  // DESIGN & CREATIVE
  // =========================================================================
  { id: 'brush', label: 'Illustration', group: 'creative', keywords: ['brush', 'painting', 'illustration', 'art', 'draw'], icon: BrushIcon },
  { id: 'pen-tool', label: 'Vector', group: 'creative', keywords: ['pen', 'vector', 'svg', 'illustrator', 'logo'], icon: PenTool01Icon },
  { id: 'pencil', label: 'Sketch', group: 'creative', keywords: ['pencil', 'sketch', 'edit', 'draft', 'wireframe'], icon: PencilEdit01Icon },
  { id: 'crop', label: 'Photo Edit', group: 'creative', keywords: ['crop', 'resize', 'photoshop', 'edit', 'media'], icon: CropIcon },
  { id: 'figma', label: 'Figma & UI', group: 'creative', keywords: ['figma', 'ui', 'ux', 'prototype', 'design system'], icon: FigmaIcon },
  { id: 'magic-wand', label: 'Effects', group: 'creative', keywords: ['magic', 'wand', 'vfx', 'filters', 'ai art'], icon: MagicWand01Icon },
  { id: 'color-picker', label: 'Color Tools', group: 'creative', keywords: ['eyedropper', 'hex', 'colors', 'palettes', 'css'], icon: ColorPickerIcon },
  { id: 'colors', label: 'Themes', group: 'creative', keywords: ['colors', 'swatches', 'branding', 'themes'], icon: ColorsIcon },
  { id: 'cube', label: '3D & Models', group: 'creative', keywords: ['3d', 'blender', 'cube', 'webgl', 'threejs', 'models'], icon: CubeIcon },
  { id: 'grid', label: 'Components', group: 'creative', keywords: ['grid', 'components', 'blocks', 'dashboard', 'ui'], icon: GridViewIcon },
  { id: 'layout', label: 'Templates', group: 'creative', keywords: ['layout', 'templates', 'websites', 'landing pages'], icon: Layout01Icon },
  { id: 'crown', label: 'Premium', group: 'creative', keywords: ['crown', 'vip', 'pro', 'royal', 'premium'], icon: CrownIcon },
  { id: 'diamond', label: 'Luxury', group: 'creative', keywords: ['diamond', 'gems', 'rare', 'valuable', 'top'], icon: Diamond01Icon },
  { id: 'gem', label: 'Hidden Gems', group: 'creative', keywords: ['gem', 'jewel', 'treasure', 'curated', 'finds'], icon: GemIcon },

  // =========================================================================
  // SECURITY & PRIVACY
  // =========================================================================
  { id: 'lock', label: 'Locked Vault', group: 'security', keywords: ['lock', 'pin', 'password', 'secure', 'private'], icon: LockKeyIcon },
  { id: 'lock-square', label: 'Safe Box', group: 'security', keywords: ['lock', 'safe', 'vault', 'encrypted', 'secret'], icon: SquareLock02Icon },
  { id: 'key', label: 'Keys & Auth', group: 'security', keywords: ['key', 'passwords', 'ssh', 'tokens', '2fa', 'auth'], icon: Key01Icon },
  { id: 'key-alt', label: 'Access Pass', group: 'security', keywords: ['key', 'access', 'license', 'credentials'], icon: Key02Icon },
  { id: 'shield-basic', label: 'Protection', group: 'security', keywords: ['shield', 'vpn', 'firewall', 'antivirus', 'guard'], icon: Shield01Icon },
  { id: 'shield-key', label: 'Zero-Trust', group: 'security', keywords: ['shield', 'key', 'encryption', 'cybersecurity'], icon: ShieldKeyIcon },
  { id: 'fingerprint', label: 'Biometrics', group: 'security', keywords: ['fingerprint', 'identity', 'passkey', 'touchid'], icon: FingerprintScanIcon },
  { id: 'qr-code', label: 'QR & Codes', group: 'security', keywords: ['qr', 'code', 'scan', 'share', 'mobile'], icon: QrCodeIcon },
  { id: 'barcode', label: 'Scanner', group: 'security', keywords: ['barcode', 'inventory', 'sku', 'scan'], icon: BarcodeScanIcon },
  { id: 'anonymous', label: 'Anonymous', group: 'security', keywords: ['anonymous', 'privacy', 'tor', 'stealth', 'hidden'], icon: AnonymousIcon },
  { id: 'eye', label: 'Watchlist', group: 'security', keywords: ['eye', 'monitor', 'watch', 'preview', 'tracking'], icon: EyeIcon },
  { id: 'eye-off', label: 'Hidden', group: 'security', keywords: ['hidden', 'private', 'concealed', 'discreet'], icon: ViewOffIcon },
  { id: 'alert', label: 'Urgent', group: 'security', keywords: ['alert', 'warning', 'important', 'emergency'], icon: Alert01Icon },
  { id: 'info', label: 'Info', group: 'security', keywords: ['info', 'information', 'about', 'faq', 'reference'], icon: InformationCircleIcon },
  { id: 'help', label: 'Support', group: 'security', keywords: ['help', 'support', 'questions', 'docs', 'forum'], icon: HelpCircleIcon },
  { id: 'check-circle', label: 'Verified', group: 'security', keywords: ['verified', 'trusted', 'checked', 'official'], icon: CheckmarkCircle01Icon },
  { id: 'restricted', label: 'Restricted', group: 'security', keywords: ['restricted', 'blocked', '18+', 'mature', 'private'], icon: UnavailableIcon },

  // =========================================================================
  // SOCIAL, FOOD, HEALTH & LIFESTYLE
  // =========================================================================
  { id: 'users', label: 'Community', group: 'lifestyle', keywords: ['users', 'community', 'forum', 'friends', 'group'], icon: UserGroupIcon },
  { id: 'team', label: 'Team', group: 'lifestyle', keywords: ['team', 'people', 'contacts', 'network', 'social'], icon: UserMultipleIcon },
  { id: 'message', label: 'Messages', group: 'lifestyle', keywords: ['message', 'dm', 'chat', 'sms', 'discord', 'slack'], icon: Message01Icon },
  { id: 'chat', label: 'Social Chat', group: 'lifestyle', keywords: ['chat', 'social', 'forums', 'reddit', 'discussions'], icon: Chatting01Icon },
  { id: 'mail', label: 'Email', group: 'lifestyle', keywords: ['mail', 'email', 'gmail', 'inbox', 'newsletters'], icon: Mail01Icon },
  { id: 'mail-open', label: 'Newsletters', group: 'lifestyle', keywords: ['newsletter', 'substack', 'digest', 'mail'], icon: MailOpen01Icon },
  { id: 'notification', label: 'Alerts', group: 'lifestyle', keywords: ['bell', 'notifications', 'reminders', 'updates'], icon: Notification01Icon },
  { id: 'megaphone', label: 'Marketing', group: 'lifestyle', keywords: ['marketing', 'ads', 'promotion', 'social media', 'pr'], icon: Megaphone01Icon },
  { id: 'share', label: 'Social Links', group: 'lifestyle', keywords: ['share', 'social', 'profiles', 'network'], icon: Share01Icon },
  { id: 'rss', label: 'Feeds', group: 'lifestyle', keywords: ['rss', 'feeds', 'blogs', 'podcasts', 'updates'], icon: RssIcon },
  { id: 'home', label: 'Home & Living', group: 'lifestyle', keywords: ['home', 'house', 'real estate', 'smart home', 'rent'], icon: Home01Icon },
  { id: 'building', label: 'Companies', group: 'lifestyle', keywords: ['building', 'company', 'enterprise', 'architecture'], icon: Building01Icon },
  { id: 'coffee', label: 'Coffee & Cafes', group: 'lifestyle', keywords: ['coffee', 'cafe', 'break', 'morning', 'drinks'], icon: Coffee01Icon },
  { id: 'pizza', label: 'Food Delivery', group: 'lifestyle', keywords: ['pizza', 'food', 'takeout', 'delivery', 'snacks'], icon: Pizza01Icon },
  { id: 'restaurant', label: 'Dining', group: 'lifestyle', keywords: ['restaurant', 'dining', 'places', 'eat', 'reviews'], icon: Restaurant01Icon },
  { id: 'chef', label: 'Recipes', group: 'lifestyle', keywords: ['chef', 'cooking', 'recipes', 'kitchen', 'baking'], icon: ChefHatIcon },
  { id: 'drink', label: 'Drinks', group: 'lifestyle', keywords: ['drink', 'cocktails', 'beverages', 'bars'], icon: DrinkIcon },
  { id: 'apple', label: 'Nutrition', group: 'lifestyle', keywords: ['apple', 'fruit', 'diet', 'nutrition', 'healthy'], icon: Apple01Icon },
  { id: 'organic', label: 'Groceries', group: 'lifestyle', keywords: ['organic', 'groceries', 'vegan', 'food', 'market'], icon: OrganicFoodIcon },
  { id: 'dumbbell', label: 'Fitness & Gym', group: 'lifestyle', keywords: ['gym', 'workout', 'fitness', 'weights', 'training'], icon: Dumbbell01Icon },
  { id: 'running', label: 'Running', group: 'lifestyle', keywords: ['running', 'cardio', 'marathon', 'strava', 'sports'], icon: WorkoutRunIcon },
  { id: 'yoga', label: 'Mindfulness', group: 'lifestyle', keywords: ['yoga', 'meditation', 'calm', 'wellness', 'stretch'], icon: Yoga01Icon },
  { id: 'basketball', label: 'Basketball', group: 'lifestyle', keywords: ['basketball', 'nba', 'sports', 'highlights'], icon: Basketball01Icon },
  { id: 'football', label: 'Football', group: 'lifestyle', keywords: ['football', 'soccer', 'sports', 'matches', 'league'], icon: FootballIcon },
  { id: 'tennis', label: 'Tennis', group: 'lifestyle', keywords: ['tennis', 'racket', 'sports', 'club'], icon: TennisBallIcon },
  { id: 'health', label: 'Healthcare', group: 'lifestyle', keywords: ['health', 'medical', 'wellness', 'fitness', 'tracker'], icon: HealthIcon },
  { id: 'heart-check', label: 'Cardio', group: 'lifestyle', keywords: ['heart', 'pulse', 'vitals', 'health'], icon: HeartCheckIcon },
  { id: 'stethoscope', label: 'Doctors', group: 'lifestyle', keywords: ['doctor', 'clinic', 'medical', 'appointments'], icon: Stethoscope02Icon },
  { id: 'first-aid', label: 'Emergency', group: 'lifestyle', keywords: ['first aid', 'pharmacy', 'medicine', 'health'], icon: FirstAidKitIcon },
  { id: 'cat', label: 'Pets', group: 'lifestyle', keywords: ['cat', 'pets', 'animals', 'vet', 'cute'], icon: CatIcon },
  { id: 'baby', label: 'Family', group: 'lifestyle', keywords: ['baby', 'kids', 'family', 'parenting'], icon: Baby01Icon },
  { id: 'shirt', label: 'Fashion', group: 'lifestyle', keywords: ['fashion', 'clothes', 'apparel', 'style', 'sneakers'], icon: Shirt01Icon },
  { id: 'watch', label: 'Watches', group: 'lifestyle', keywords: ['watch', 'accessories', 'luxury', 'wearables'], icon: Watch01Icon },
  { id: 'glasses', label: 'Eyewear', group: 'lifestyle', keywords: ['glasses', 'reading', 'style', 'nerd'], icon: GlassesIcon },
  { id: 'backpack', label: 'Gear & EDC', group: 'lifestyle', keywords: ['backpack', 'gear', 'edc', 'school', 'carry'], icon: Backpack01Icon },
  { id: 'sofa', label: 'Interior', group: 'lifestyle', keywords: ['sofa', 'furniture', 'decor', 'living room', 'ikea'], icon: Sofa01Icon },
  { id: 'lamp', label: 'Desk Setup', group: 'lifestyle', keywords: ['lamp', 'desk', 'lighting', 'setup', 'workspace'], icon: Lamp01Icon },
  { id: 'bed', label: 'Sleep', group: 'lifestyle', keywords: ['bed', 'sleep', 'rest', 'bedroom', 'stays'], icon: BedIcon },

  // =========================================================================
  // TRAVEL, MOBILITY & NATURE
  // =========================================================================
  { id: 'airplane', label: 'Travel', group: 'travel', keywords: ['airplane', 'flights', 'travel', 'vacation', 'trips'], icon: Airplane01Icon },
  { id: 'takeoff', label: 'Flights', group: 'travel', keywords: ['flight', 'departure', 'airline', 'booking', 'airport'], icon: AirplaneTakeOff01Icon },
  { id: 'car', label: 'Automotive', group: 'travel', keywords: ['car', 'auto', 'driving', 'ev', 'vehicles', 'roadtrip'], icon: Car01Icon },
  { id: 'bicycle', label: 'Cycling', group: 'travel', keywords: ['bike', 'bicycle', 'cycling', 'commute', 'trails'], icon: BicycleIcon },
  { id: 'bus', label: 'Transit', group: 'travel', keywords: ['bus', 'transit', 'commute', 'public transport'], icon: Bus01Icon },
  { id: 'train', label: 'Rail & Metro', group: 'travel', keywords: ['train', 'metro', 'rail', 'subway', 'tickets'], icon: Train01Icon },
  { id: 'ship', label: 'Cruises', group: 'travel', keywords: ['ship', 'boat', 'cruise', 'sailing', 'sea'], icon: ShipIcon },
  { id: 'map-pin', label: 'Places', group: 'travel', keywords: ['map', 'places', 'pin', 'bookmarks', 'bucket list'], icon: MapPinIcon },
  { id: 'location', label: 'Maps & GPS', group: 'travel', keywords: ['location', 'maps', 'directions', 'nearby'], icon: Location01Icon },
  { id: 'earth', label: 'World', group: 'travel', keywords: ['earth', 'planet', 'global', 'geography', 'travel'], icon: EarthIcon },
  { id: 'hotel', label: 'Hotels', group: 'travel', keywords: ['hotel', 'airbnb', 'stays', 'resort', 'booking'], icon: Hotel01Icon },
  { id: 'hospital', label: 'Clinics', group: 'travel', keywords: ['hospital', 'medical', 'emergency', 'care'], icon: Hospital01Icon },
  { id: 'sun', label: 'Weather', group: 'travel', keywords: ['sun', 'summer', 'weather', 'forecast', 'day'], icon: Sun01Icon },
  { id: 'moon', label: 'Night Mode', group: 'travel', keywords: ['moon', 'night', 'sleep', 'dark', 'astronomy'], icon: Moon01Icon },
  { id: 'rain', label: 'Climate', group: 'travel', keywords: ['rain', 'weather', 'storm', 'forecast'], icon: CloudRainIcon },
  { id: 'leaf', label: 'Nature', group: 'travel', keywords: ['leaf', 'nature', 'eco', 'sustainability', 'plants'], icon: Leaf01Icon },
  { id: 'tree', label: 'Outdoors', group: 'travel', keywords: ['tree', 'forest', 'parks', 'gardening', 'outdoors'], icon: Tree01Icon },
  { id: 'flower', label: 'Gardening', group: 'travel', keywords: ['flower', 'botany', 'garden', 'spring', 'floral'], icon: FlowerIcon },
  { id: 'mountain', label: 'Hiking', group: 'travel', keywords: ['mountain', 'hiking', 'trekking', 'adventure', 'alps'], icon: MountainIcon },
  { id: 'beach', label: 'Vacation', group: 'travel', keywords: ['beach', 'holiday', 'island', 'ocean', 'summer'], icon: BeachIcon },
  { id: 'campfire', label: 'Camping', group: 'travel', keywords: ['campfire', 'camping', 'outdoors', 'bonfire'], icon: CampfireIcon },
  { id: 'tent', label: 'Backpacking', group: 'travel', keywords: ['tent', 'camp', 'wilderness', 'festival'], icon: TentIcon },
  { id: 'umbrella', label: 'Insurance', group: 'travel', keywords: ['umbrella', 'insurance', 'rain', 'coverage', 'beach'], icon: UmbrellaIcon },
];

export const FEATURED_CATEGORY_ICONS: ReadonlyArray<CategoryIconEntry> = CATEGORY_ICONS.filter(
  (entry) => entry.featured
);

const ICON_BY_ID: ReadonlyMap<string, CategoryIconEntry> = new Map(
  CATEGORY_ICONS.map((entry) => [entry.id, entry])
);

const LEGACY_ICON_ALIASES: Readonly<Record<string, string>> = {
  entertainment: 'clapperboard',
  study: 'graduation-cap',
  education: 'book-open',
  docs: 'documentation',
  article: 'documentation',
  information: 'compass',
  work: 'briefcase',
  reading: 'bookmark',
  bookmark_raw: 'bookmark-simple',
  development: 'code',
  dev: 'code',
  adult: '18+',
  eighteen: '18+',
  incognito: '18+',
  tasks: 'check-square',
  analytics: 'trending-up',
  ideas: 'lightbulb',
  finance: 'wallet',
  design: 'palette',
  film_raw: 'film',
};

const DEFAULT_ICON_ENTRY: CategoryIconEntry =
  ICON_BY_ID.get('folder') || CATEGORY_ICONS[0];

export function resolveCategoryIconEntry(name?: string): CategoryIconEntry {
  const normalized = (name || '').toLowerCase().trim();
  if (!normalized) return DEFAULT_ICON_ENTRY;

  const direct = ICON_BY_ID.get(normalized);
  if (direct) return direct;

  const aliasedId = LEGACY_ICON_ALIASES[normalized];
  if (aliasedId) {
    const aliased = ICON_BY_ID.get(aliasedId);
    if (aliased) return aliased;
  }

  return DEFAULT_ICON_ENTRY;
}

export function filterCategoryIcons(
  query: string,
  group: CategoryIconGroup = 'all'
): CategoryIconEntry[] {
  const normalizedQuery = query.trim().toLowerCase();
  const baseList =
    group === 'all'
      ? CATEGORY_ICONS
      : CATEGORY_ICONS.filter((entry) => entry.group === group);

  if (!normalizedQuery) {
    return [...baseList];
  }

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);

  const scored: Array<{ entry: CategoryIconEntry; score: number }> = [];

  for (const entry of baseList) {
    const idLower = entry.id.toLowerCase();
    const labelLower = entry.label.toLowerCase();
    const groupLower = entry.group.toLowerCase();
    const haystack = [idLower, labelLower, groupLower, ...entry.keywords].join(' ');

    const matchesAll = tokens.every((tok) => haystack.includes(tok));
    if (!matchesAll) continue;

    let score = 0;
    if (idLower === normalizedQuery || labelLower === normalizedQuery) {
      score += 100;
    } else if (labelLower.startsWith(normalizedQuery) || idLower.startsWith(normalizedQuery)) {
      score += 60;
    } else if (entry.keywords.some((k) => k === normalizedQuery)) {
      score += 50;
    } else if (entry.keywords.some((k) => k.startsWith(normalizedQuery))) {
      score += 30;
    } else {
      score += 10;
    }

    if (entry.featured) score += 5;
    scored.push({ entry, score });
  }

  scored.sort((a, b) => b.score - a.score || a.entry.label.localeCompare(b.entry.label));
  return scored.map((item) => item.entry);
}
