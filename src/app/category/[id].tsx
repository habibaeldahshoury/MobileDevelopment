import { FlatList, Text, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { CATEGORIES } from "@/data/categories";
import type { Product } from "@/data/products";
import { useProducts } from "@/context/products";
import ProductCard from "@/components/ProductCard";
import BackButton from "@/components/BackButton";

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const categoryId = Array.isArray(id) ? id[0] : id;
  const { products } = useProducts();
  const category = CATEGORIES.find((item) => item.id === categoryId);
  const categoryProducts = products.filter((item) => item.categoryId === categoryId);
  const rows: (Product | null)[] =
    categoryProducts.length % 2 ? [...categoryProducts, null] : categoryProducts;

  if (!category) {
    return (
      <View className="flex-1 bg-background px-4">
        <BackButton label="Categories" fallback="/categories" />
        <View className="flex-1 items-center justify-center">
          <Text className="text-center text-base text-muted">Category not found</Text>
        </View>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: category.title, headerShown: true }} />
      <FlatList
        data={rows}
        keyExtractor={(item, index) => item?.id ?? `spacer-${index}`}
        numColumns={2}
        className="flex-1 bg-background"
        columnWrapperClassName="mb-3 gap-3"
        contentContainerClassName="p-4 pb-10"
        ListHeaderComponent={
          <View className="mb-4">
            <BackButton label="Categories" fallback="/categories" />
            <View className="mt-2 flex-row items-center gap-3">
              <View
                className="h-12 w-12 items-center justify-center rounded-2xl"
                style={{ backgroundColor: category.color }}
              >
                <Text className="text-2xl">{category.emoji}</Text>
              </View>
              <View className="flex-1">
                <Text className="text-[28px] font-extrabold text-foreground">{category.title}</Text>
                <Text className="text-xs text-muted">
                  {categoryProducts.length} {categoryProducts.length === 1 ? "item" : "items"}
                </Text>
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          <Text className="text-center text-base text-muted">No products available</Text>
        }
        renderItem={({ item }) =>
          item ? (
            <ProductCard
              product={item}
              onPress={() => router.push({ pathname: "/productDetail/[id]", params: { id: item.id } })}
            />
          ) : (
            <View className="flex-1" />
          )
        }
      />
    </>
  );
}
