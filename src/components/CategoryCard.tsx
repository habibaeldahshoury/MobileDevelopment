import Feather from "@expo/vector-icons/Feather";
import { Image, Pressable, Text, View } from "react-native";
import type { CATEGORIES } from "@/data/categories";
import type { Product } from "@/data/products";
import { formatPrice } from "@/utils/format";

type Props = {
  category: CATEGORIES;
  index: number;
  products: Product[];
  onPress: () => void;
};

export default function CategoryCard({ category, index, products, onPress }: Props) {
  const lowestPrice = products.length ? Math.min(...products.map((product) => product.price)) : 0;
  const saleCount = products.filter((product) => product.oldPrice).length;
  const thumbnails = products.filter((product) => product.image).slice(0, 3);
  const remaining = products.length - thumbnails.length;
  const tilt = index % 2 === 0 ? "12deg" : "-10deg";

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${category.title}, ${products.length} products`}
      className="min-h-[200px] overflow-hidden rounded-[28px] p-5 active:opacity-90"
      style={{ backgroundColor: category.color }}
    >
      <View className="absolute -right-12 -top-14 h-52 w-52 rounded-full bg-white/10" />
      <View className="absolute -bottom-20 -left-12 h-44 w-44 rounded-full bg-black/10" />
      <Text className="absolute right-5 top-3 text-[78px]" style={{ transform: [{ rotate: tilt }] }}>
        {category.emoji}
      </Text>

      <View className="flex-row items-center gap-2">
        <Text className="text-xs font-black text-white/60">{String(index + 1).padStart(2, "0")}</Text>
        <View className="h-px w-6 bg-white/40" />
        <Text className="text-[11px] font-bold uppercase tracking-widest text-white/80">
          {products.length} {products.length === 1 ? "piece" : "pieces"}
        </Text>
      </View>

      <Text className="mt-9 text-[28px] font-black leading-8 text-white">{category.title}</Text>
      <Text className="mt-1 text-[13px] font-medium text-white/80">
        {products.length ? `From ${formatPrice(lowestPrice)}` : "New drops coming soon"}
        {saleCount ? ` · ${saleCount} on sale` : ""}
      </Text>

      <View className="mt-5 flex-row items-center justify-between">
        <View className="flex-row">
          {thumbnails.map((product, position) => (
            <Image
              key={product.id}
              source={{ uri: product.image }}
              className={`h-11 w-11 rounded-full border-2 bg-white/30 ${position ? "-ml-3" : ""}`}
              style={{ borderColor: category.color }}
            />
          ))}
          {remaining > 0 ? (
            <View
              className={`h-11 w-11 items-center justify-center rounded-full border-2 bg-white ${thumbnails.length ? "-ml-3" : ""}`}
              style={{ borderColor: category.color }}
            >
              <Text className="text-xs font-extrabold" style={{ color: category.color }}>
                +{remaining}
              </Text>
            </View>
          ) : null}
        </View>

        <View className="flex-row items-center gap-1.5 rounded-full bg-white px-4 py-2.5">
          <Text className="text-[13px] font-bold" style={{ color: category.color }}>
            Explore
          </Text>
          <Feather name="arrow-up-right" size={15} color={category.color} />
        </View>
      </View>
    </Pressable>
  );
}
