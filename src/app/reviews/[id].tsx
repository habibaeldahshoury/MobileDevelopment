import BackButton from '@/components/BackButton';
import ReviewItem from '@/components/ReviewProduct';
import { useProducts } from '@/context/products';
import { useReviews } from '@/hooks/useReviews';
import { ApiError, errorMessage } from '@/services/api';
import colors from '@/theme/colors';
import { REVIEW_MAX_LENGTH, validateReview } from '@/utils/reviews';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Keyboard, Pressable, Text, TextInput, View } from 'react-native';

export default function ReviewsScreen() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const productId = (Array.isArray(id) ? id[0] : id) ?? '';
  const { products } = useProducts();
  const product = products.find((item) => item.id === productId);
  const { reviews, status, error, reload, addReview, average } = useReviews(product?.id);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit() {
    if (isSubmitting) return;
    const nextErrors = validateReview({ rating, comment: text });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      await addReview({ rating, comment: text.trim() });
      setText('');
      setRating(0);
      Keyboard.dismiss();
    } catch (submitError) {
      if (submitError instanceof ApiError && Object.keys(submitError.fields).length > 0) {
        setErrors(submitError.fields);
      } else {
        Alert.alert('Review not posted', errorMessage(submitError));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <FlatList
      data={status === 'ready' ? reviews : []}
      keyExtractor={(item) => item.id}
      className="flex-1 bg-background"
      contentContainerClassName="gap-2.5 p-4"
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View className="gap-3">
          <Stack.Screen options={{ title: 'Reviews' }} />
          <BackButton label="Product" fallback={{ pathname: '/productDetail/[id]', params: { id: productId } }} />
          <View className="flex-row items-center gap-4 rounded-2xl bg-surface p-4">
            <View className="h-16 w-16 items-center justify-center rounded-2xl bg-accent/15">
              <Text className="text-2xl font-black text-foreground">{average ? average.toFixed(1) : '–'}</Text>
            </View>
            <View className="flex-1">
              <Text numberOfLines={1} className="text-base font-bold text-foreground">
                {product?.name ?? 'Product reviews'}
              </Text>
              <Text className="mt-0.5 text-xs text-muted">
                {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'} from shoppers
              </Text>
            </View>
          </View>
        </View>
      }
      renderItem={({ item }) => <ReviewItem user={item.user} rating={item.rating} comment={item.comment} />}
      ListEmptyComponent={
        status === 'loading' ? (
          <ActivityIndicator color={colors.primary} style={{ paddingVertical: 24 }} />
        ) : status === 'error' ? (
          <Pressable onPress={reload} className="items-center gap-1 rounded-2xl bg-surface p-5 active:opacity-70">
            <Text className="text-center text-sm text-red-600">{error}</Text>
            <Text className="text-xs font-bold text-primary">Tap to retry</Text>
          </Pressable>
        ) : (
          <Text className="py-6 text-center text-sm text-muted">No reviews yet. Be the first!</Text>
        )
      }
      ListFooterComponent={
        <View className="mt-2 gap-2.5 rounded-2xl bg-surface p-4">
          <Text className="text-[15px] font-bold text-foreground">Write a review</Text>

          <View className="flex-row gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <Pressable
                key={star}
                accessibilityRole="button"
                accessibilityLabel={`${star} star${star === 1 ? '' : 's'}`}
                hitSlop={6}
                onPress={() => {
                  setRating(star);
                  if (errors.rating) setErrors((prev) => ({ ...prev, rating: '' }));
                }}
              >
                <FontAwesome name={star <= rating ? 'star' : 'star-o'} size={28} color={colors.accent} />
              </Pressable>
            ))}
          </View>
          {errors.rating ? <Text className="text-xs text-red-600">{errors.rating}</Text> : null}

          <TextInput
            value={text}
            onChangeText={(value) => {
              setText(value);
              if (errors.comment) setErrors((prev) => ({ ...prev, comment: '' }));
            }}
            placeholder="What did you like or dislike?"
            placeholderTextColor={colors.muted}
            multiline
            maxLength={REVIEW_MAX_LENGTH + 50}
            className={`min-h-[90px] rounded-[10px] border bg-background p-3 text-foreground ${
              errors.comment ? 'border-red-500' : 'border-gray-300'
            }`}
            style={{ textAlignVertical: 'top' }}
          />
          <View className="flex-row justify-between">
            <Text className="flex-1 text-xs text-red-600">{errors.comment ?? ''}</Text>
            <Text className="text-xs text-muted">
              {text.trim().length}/{REVIEW_MAX_LENGTH}
            </Text>
          </View>

          <Pressable
            className={`items-center rounded-xl bg-primary p-3 active:opacity-80 ${isSubmitting ? 'opacity-60' : ''}`}
            onPress={submit}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text className="font-bold text-white">Submit review</Text>
            )}
          </Pressable>
        </View>
      }
    />
  );
}
