import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, ScrollView, Text, View } from 'react-native';
import ProductCard from '@/components/ProductCard';
import { useProducts } from '@/context/products';
import { CATEGORIES } from '@/data/categories';
import type { Product } from '@/data/products';
import { useDeliveryLocation } from '@/hooks/useDeliveryLocation';
import colors from '@/theme/colors';
import { discountPercent, formatPrice } from '@/utils/format';

type Filter = 'all' | 'sale' | string;

const FILTERS: { key: Filter; label: string; emoji: string }[] = [
  { key: 'all', label: 'All', emoji: '✨' },
  { key: 'sale', label: 'On sale', emoji: '🔥' },
  ...CATEGORIES.map(category => ({
    key: category.id,
    label: category.title.replace(' Clothes', ''),
    emoji: category.emoji,
  })),
];

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function openProduct(product: Product) {
  router.push({ pathname: '/productDetail/[id]', params: { id: product.id } });
}

function LocationChip() {
  const { status, label, error, refresh } = useDeliveryLocation();
  const locating = status === 'locating';
  const title =
    status === 'ready' && label
      ? label
      : locating
        ? 'Finding your location…'
        : status === 'error'
          ? label ?? 'Location unavailable'
          : 'Use my current location';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Update delivery location"
      onPress={refresh}
      disabled={locating}
      className="flex-row items-center gap-3 rounded-2xl border border-gray-200 bg-surface px-3.5 py-3 active:opacity-80">
      <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
        <Feather name="map-pin" size={16} color={colors.primary} />
      </View>
      <View className="flex-1">
        <Text className="text-[10px] font-bold uppercase tracking-widest text-muted">Deliver to</Text>
        <Text numberOfLines={1} className="text-sm font-bold text-foreground">
          {title}
        </Text>
        {status === 'error' && error ? (
          <Text numberOfLines={2} className="mt-0.5 text-[11px] text-red-600">
            {error}
          </Text>
        ) : null}
      </View>
      {locating ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : (
        <Feather name="crosshair" size={16} color={colors.muted} />
      )}
    </Pressable>
  );
}

function HeroBanner({ maxOff, saleCount, onPress }: { maxOff: number; saleCount: number; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="overflow-hidden rounded-[28px] bg-primary p-5 active:opacity-90">
      <View className="absolute -right-14 -top-16 h-48 w-48 rounded-full bg-white/10" />
      <View className="absolute -bottom-24 right-6 h-44 w-44 rounded-full bg-accent/30" />
      <Text className="absolute bottom-2 right-5 text-[68px]" style={{ transform: [{ rotate: '-12deg' }] }}>
        🛍️
      </Text>

      <View className="self-start rounded-full bg-white/15 px-3 py-1">
        <Text className="text-[10px] font-bold uppercase tracking-widest text-white">Season sale</Text>
      </View>
      <Text className="mt-3 text-[32px] font-black leading-[36px] text-white">
        Up to {maxOff}%{'\n'}off
      </Text>
      <Text className="mt-1.5 text-[13px] text-white/80">
        {saleCount} {saleCount === 1 ? 'pick' : 'picks'} marked down this week
      </Text>
      <View className="mt-4 flex-row items-center gap-2 self-start rounded-full bg-white px-4 py-2.5">
        <Text className="text-[13px] font-bold text-primary">Shop the sale</Text>
        <Feather name="arrow-right" size={14} color={colors.primary} />
      </View>
    </Pressable>
  );
}

function DealCard({ product }: { product: Product }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => openProduct(product)}
      className="w-[148px] overflow-hidden rounded-[20px] border border-gray-100 bg-surface active:opacity-90">
      <Image source={{ uri: product.image }} className="h-[118px] w-full bg-gray-100" resizeMode="cover" />
      <View className="absolute left-2 top-2 rounded-full bg-accent px-2 py-0.5">
        <Text className="text-[10px] font-extrabold text-foreground">
          -{discountPercent(product.price, product.oldPrice)}%
        </Text>
      </View>
      <View className="gap-0.5 p-2.5">
        <Text numberOfLines={1} className="text-[13px] font-semibold text-foreground">
          {product.name}
        </Text>
        <View className="flex-row items-baseline gap-1.5">
          <Text className="text-[13px] font-extrabold text-primary">{formatPrice(product.price)}</Text>
          {product.oldPrice ? (
            <Text className="text-[10px] text-muted line-through">{product.oldPrice}</Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

function SectionTitle({ title, caption, action, onAction }: {
  title: string;
  caption?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View className="flex-row items-end justify-between">
      <View>
        <Text className="text-lg font-extrabold tracking-tight text-foreground">{title}</Text>
        {caption ? <Text className="text-xs text-muted">{caption}</Text> : null}
      </View>
      {action ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8} className="active:opacity-70">
          <Text className="text-[13px] font-bold text-primary">{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export default function HomeScreen() {
  const { products, profile, cart, status, error, reload } = useProducts();
  const [filter, setFilter] = useState<Filter>('all');

  const deals = useMemo(
    () =>
      products
        .filter(product => product.oldPrice && product.image)
        .sort((a, b) => discountPercent(b.price, b.oldPrice) - discountPercent(a.price, a.oldPrice)),
    [products],
  );
  const maxOff = deals.length ? discountPercent(deals[0].price, deals[0].oldPrice) : 0;
  const saleCount = products.filter(product => product.oldPrice).length;

  const visible = useMemo(() => {
    if (filter === 'all') return products;
    if (filter === 'sale') return products.filter(product => product.oldPrice);
    return products.filter(product => product.categoryId === filter);
  }, [filter, products]);

  const rows: (Product | null)[] = visible.length % 2 ? [...visible, null] : visible;
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const firstName = profile.name.split(' ')[0] || 'there';
  const activeFilter = FILTERS.find(option => option.key === filter);

  return (
    <FlatList
      data={rows}
      keyExtractor={(product, index) => product?.id ?? `spacer-${index}`}
      numColumns={2}
      className="flex-1 bg-background"
      columnWrapperClassName="mb-3 gap-3"
      contentContainerClassName="px-5 pb-8"
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <View className="gap-5 pb-4">
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-1">
              <Text className="text-[13px] font-medium text-muted">{greeting()},</Text>
              <Text numberOfLines={1} className="text-[28px] font-black tracking-tight text-foreground">
                {firstName} 👋
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open cart, ${cartCount} items`}
              onPress={() => router.push('/cart')}
              className="h-12 w-12 items-center justify-center rounded-2xl border border-gray-200 bg-surface active:opacity-70">
              <Feather name="shopping-bag" size={20} color={colors.foreground} />
              {cartCount > 0 ? (
                <View className="absolute -right-1.5 -top-1.5 h-5 min-w-[20px] items-center justify-center rounded-full bg-accent px-1">
                  <Text className="text-[10px] font-extrabold text-foreground">{cartCount}</Text>
                </View>
              ) : null}
            </Pressable>
          </View>

          <LocationChip />

          {status === 'error' ? (
            <Pressable
              accessibilityRole="button"
              onPress={reload}
              className="flex-row items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-3 active:opacity-80">
              <Feather name="cloud-off" size={18} color="#DC2626" />
              <View className="flex-1">
                <Text className="text-[13px] font-bold text-red-700">Offline mode</Text>
                <Text numberOfLines={2} className="text-xs text-red-700">
                  {error} Tap to retry.
                </Text>
              </View>
            </Pressable>
          ) : null}

          <HeroBanner maxOff={maxOff} saleCount={saleCount} onPress={() => setFilter('sale')} />

          {deals.length ? (
            <View className="gap-3">
              <SectionTitle title="Hot deals" caption="Biggest price drops first" action="See all" onAction={() => setFilter('sale')} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3 pr-5">
                {deals.map(product => (
                  <DealCard key={product.id} product={product} />
                ))}
              </ScrollView>
            </View>
          ) : null}

          <View className="gap-3">
            <SectionTitle
              title={filter === 'all' ? 'Just for you' : `${activeFilter?.label ?? 'Filtered'} picks`}
              caption={`${visible.length} ${visible.length === 1 ? 'item' : 'items'}`}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 pr-5">
              {FILTERS.map(option => {
                const active = option.key === filter;
                return (
                  <Pressable
                    key={option.key}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setFilter(option.key)}
                    className={`flex-row items-center gap-1.5 rounded-full px-4 py-2.5 active:opacity-70 ${
                      active ? 'bg-foreground' : 'border border-gray-200 bg-surface'
                    }`}>
                    <Text className="text-[13px]">{option.emoji}</Text>
                    <Text className={`text-[13px] font-semibold ${active ? 'text-white' : 'text-foreground'}`}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      }
      ListEmptyComponent={
        <View className="items-center gap-1.5 rounded-2xl border border-gray-200 bg-surface px-5 py-10">
          <Text className="text-base font-semibold text-foreground">Nothing here yet</Text>
          <Text className="text-center text-[13px] text-muted">Try another filter.</Text>
        </View>
      }
      renderItem={({ item }) =>
        item ? <ProductCard product={item} onPress={() => openProduct(item)} /> : <View className="flex-1" />
      }
    />
  );
}
