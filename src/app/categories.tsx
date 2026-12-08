import Feather from "@expo/vector-icons/Feather";
import { router } from "expo-router";
import { useMemo } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import CategoryCard from "@/components/CategoryCard";
import { useProducts } from "@/context/products";
import { CATEGORIES } from "@/data/categories";
import colors from "@/theme/colors";
import { discountPercent, formatPrice } from "@/utils/format";

export default function CategoriesScreen() {
  const { products } = useProducts();

  const types = useMemo(() => {
    const counts = new Map<string, number>();
    products.forEach((product) => counts.set(product.category, (counts.get(product.category) ?? 0) + 1));
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [products]);

  const spotlight = useMemo(
    () =>
      products
        .filter((product) => product.oldPrice && product.image)
        .sort((a, b) => discountPercent(b.price, b.oldPrice) - discountPercent(a.price, a.oldPrice))[0],
    [products],
  );

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="gap-4 px-5 pb-8"
      showsVerticalScrollIndicator={false}
    >
      <View className="mb-1">
        <Text className="text-xs font-bold uppercase tracking-[3px] text-primary">Explore</Text>
        <Text className="text-[30px] font-black tracking-tight text-foreground">Categories</Text>
        <Text className="mt-0.5 text-sm text-muted">
          {CATEGORIES.length} collections · {products.length} pieces to discover
        </Text>
      </View>

      {CATEGORIES.map((category, index) => (
        <CategoryCard
          key={category.id}
          category={category}
          index={index}
          products={products.filter((product) => product.categoryId === category.id)}
          onPress={() => router.push({ pathname: "/category/[id]", params: { id: category.id } })}
        />
      ))}

      <View className="mt-2 gap-3">
        <View>
          <Text className="text-lg font-extrabold tracking-tight text-foreground">Shop by type</Text>
          <Text className="text-xs text-muted">Jump straight to what you need</Text>
        </View>
        <View className="flex-row flex-wrap gap-2.5">
          {types.map(([type, count]) => (
            <Pressable
              key={type}
              accessibilityRole="button"
              accessibilityLabel={`${type}, ${count} items`}
              onPress={() => router.push({ pathname: "/search-results", params: { q: type } })}
              className="flex-row items-center gap-2 rounded-2xl border border-gray-200 bg-surface py-2.5 pl-3.5 pr-2.5 active:opacity-70"
            >
              <Text className="text-[13px] font-semibold text-foreground">{type}</Text>
              <View className="min-w-[22px] items-center rounded-full bg-primary/10 px-1.5 py-0.5">
                <Text className="text-[11px] font-bold text-primary">{count}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      </View>

      {spotlight ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: "/productDetail/[id]", params: { id: spotlight.id } })}
          className="mt-2 flex-row items-center gap-4 overflow-hidden rounded-[28px] bg-foreground p-4 active:opacity-90"
        >
          <View className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/5" />
          <View className="flex-1 gap-1">
            <View className="self-start rounded-full bg-accent px-2.5 py-1">
              <Text className="text-[10px] font-extrabold uppercase tracking-widest text-foreground">
                Biggest drop · -{discountPercent(spotlight.price, spotlight.oldPrice)}%
              </Text>
            </View>
            <Text numberOfLines={2} className="mt-1 text-lg font-extrabold leading-6 text-white">
              {spotlight.name}
            </Text>
            <View className="flex-row items-baseline gap-2">
              <Text className="text-base font-black text-white">{formatPrice(spotlight.price)}</Text>
              {spotlight.oldPrice ? (
                <Text className="text-xs text-white/50 line-through">{formatPrice(spotlight.oldPrice)}</Text>
              ) : null}
            </View>
            <View className="mt-1 flex-row items-center gap-1.5">
              <Text className="text-xs font-bold text-accent">Grab it</Text>
              <Feather name="arrow-right" size={13} color={colors.accent} />
            </View>
          </View>
          <Image source={{ uri: spotlight.image }} className="h-28 w-28 rounded-2xl bg-white/10" />
        </Pressable>
      ) : null}
    </ScrollView>
  );
}
