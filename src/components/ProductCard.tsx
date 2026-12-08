import Feather from "@expo/vector-icons/Feather";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Image, Pressable, Text, View } from "react-native";
import { useProducts } from "@/context/products";
import type { Product } from "@/data/products";
import colors from "@/theme/colors";
import { discountPercent, formatPrice } from "@/utils/format";

type Props = {
  product: Product;
  onPress: () => void;
};

export default function ProductCard({ product, onPress }: Props) {
  const { isWishlisted, toggleWishlist, isInCart, addToCart } = useProducts();
  const favourite = isWishlisted(product.id);
  const inCart = isInCart(product.id);
  const off = discountPercent(product.price, product.oldPrice);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${product.name}, ${formatPrice(product.price)}`}
      className="flex-1 overflow-hidden rounded-[22px] border border-gray-100 bg-surface active:opacity-90"
    >
      <View>
        {product.image ? (
          <Image source={{ uri: product.image }} className="h-[176px] w-full bg-gray-100" resizeMode="cover" />
        ) : (
          <View className="h-[176px] w-full items-center justify-center bg-primary/5">
            <Feather name="image" size={28} color={colors.muted} />
          </View>
        )}

        {off > 0 ? (
          <View className="absolute left-2.5 top-2.5 rounded-full bg-foreground px-2 py-1">
            <Text className="text-[10px] font-extrabold text-white">-{off}%</Text>
          </View>
        ) : null}

        <Pressable
          onPress={() => toggleWishlist(product.id)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={favourite ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className="absolute right-2.5 top-2.5 h-9 w-9 items-center justify-center rounded-full bg-white/90 active:opacity-70"
        >
          <FontAwesome name={favourite ? "heart" : "heart-o"} size={15} color={favourite ? "#E11D48" : colors.foreground} />
        </Pressable>
      </View>

      <View className="gap-0.5 p-3">
        <Text className="text-[10px] font-bold uppercase tracking-widest text-muted">{product.category}</Text>
        <Text numberOfLines={1} className="text-[15px] font-bold text-foreground">
          {product.name}
        </Text>
        {product.rating ? (
          <View className="flex-row items-center gap-1">
            <FontAwesome name="star" size={11} color={colors.accent} />
            <Text className="text-xs font-semibold text-muted">{product.rating.toFixed(1)}</Text>
          </View>
        ) : null}

        <View className="mt-1.5 flex-row items-end justify-between gap-2">
          <View className="flex-1">
            {product.oldPrice ? (
              <Text className="text-[11px] text-muted line-through">{formatPrice(product.oldPrice)}</Text>
            ) : null}
            <Text numberOfLines={1} className="text-base font-extrabold text-primary">
              {formatPrice(product.price)}
            </Text>
          </View>
          <Pressable
            onPress={() => addToCart(product.id)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={inCart ? `Add another ${product.name} to cart` : `Add ${product.name} to cart`}
            className={`h-9 w-9 items-center justify-center rounded-full active:opacity-70 ${
              inCart ? "bg-primary" : "bg-foreground"
            }`}
          >
            <Feather name={inCart ? "check" : "plus"} size={16} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}
