import { router } from "expo-router"
import { Heart, Pencil, Sparkles, Star, Trash2 } from "lucide-react-native"
import { useEffect, useState } from "react"
import { Alert, Pressable, View } from "react-native"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AppText } from "@/components/ui/text"
import { useAuth } from "@/context/auth-provider"
import {
  createReviewComment,
  deleteProductReview,
  deleteReviewComment,
  submitProductReview,
  toggleProductReviewCommentLike,
  toggleProductReviewLike,
  updateProductReview,
  updateReviewComment,
  type ProductReview,
  type ReviewComment,
} from "@/lib/api/reviews"
import { t } from "@/lib/i18n/strings"
import { notifyError, notifySuccess } from "@/lib/notifications"
import { productReviewsPath } from "@/lib/product-routes"
import { useAppTheme } from "@/theme/theme-provider"

function confirmDelete(onYes: () => void) {
  Alert.alert(t.delete, undefined, [
    { text: t.cancel, style: "cancel" },
    { text: "OK", style: "destructive", onPress: onYes },
  ])
}

function LikeButton({ count, liked, onToggle }: { count: number; liked: boolean; onToggle: () => Promise<{ liked: boolean; like_count: number }> }) {
  const { colors } = useAppTheme()
  const { isAuthenticated } = useAuth()
  const [state, setState] = useState({ liked, count })
  useEffect(() => setState({ liked, count }), [liked, count])
  return (
    <Pressable
      disabled={!isAuthenticated}
      onPress={async () => {
        try {
          const r = await onToggle()
          setState({ liked: r.liked, count: r.like_count })
        } catch (err) {
          notifyError(err)
        }
      }}
      style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, borderWidth: 1, borderColor: colors.border }}
    >
      <Heart size={14} color={state.liked ? colors.red500 : colors.mutedForeground} fill={state.liked ? colors.red500 : "transparent"} />
      <AppText size={12} muted>
        {state.count}
      </AppText>
    </Pressable>
  )
}

export function StarPicker({ value, onChange, disabled }: { value: number; onChange: (n: number) => void; disabled?: boolean }) {
  const { isDark } = useAppTheme()
  return (
    <View style={{ flexDirection: "row", gap: 4 }} accessibilityLabel={t.rating}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} disabled={disabled} onPress={() => onChange(n)} accessibilityLabel={t.starsAria(n)} style={{ padding: 2 }}>
          <Star size={28} color={n <= value ? (isDark ? "#22d3ee" : "#f59e0b") : isDark ? "#52525b" : "#d4d4d8"} fill={n <= value ? (isDark ? "#22d3ee" : "#f59e0b") : "transparent"} />
        </Pressable>
      ))}
    </View>
  )
}

export function ProductReviewForm({ productId, seed, onSaved }: { productId: number; seed: { reviewId: number | null; rating: number; body: string }; onSaved: () => Promise<void> }) {
  const { isDark, colors } = useAppTheme()
  const { isAuthenticated } = useAuth()
  const [rating, setRating] = useState(seed.rating)
  const [body, setBody] = useState(seed.body)
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => {
    setRating(seed.rating)
    setBody(seed.body)
  }, [seed.reviewId, seed.rating, seed.body])
  const isUpdate = seed.reviewId != null
  const next = productReviewsPath(productId)
  if (!isAuthenticated) {
    return (
      <View style={{ borderRadius: 12, borderWidth: 1, borderColor: isDark ? "#164e63" : "rgba(6,182,212,0.3)", backgroundColor: isDark ? "rgba(24,24,27,0.6)" : "rgba(6,182,212,0.06)", padding: 20, flexDirection: "row", gap: 12 }}>
        <Sparkles size={20} color={isDark ? "#22d3ee" : "#0e7490"} style={{ marginTop: 2 }} />
        <View style={{ flex: 1, gap: 4 }}>
        <AppText size={14} weight="semibold">
          {t.signInToReview}
        </AppText>
        <AppText size={12} muted>
          {t.reviewsRequireAccount}
        </AppText>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
          <Button size="sm" variant="auth" label={t.signIn} onPress={() => router.push({ pathname: "/login", params: { next } })} />
          <Button size="sm" variant="outline" label={t.createAccount} onPress={() => router.push({ pathname: "/register", params: { next } })} />
        </View>
        </View>
      </View>
    )
  }
  const submit = async () => {
    setSubmitting(true)
    try {
      const payload = { rating, body: body.trim() }
      if (isUpdate && seed.reviewId != null) {
        await updateProductReview(productId, seed.reviewId, payload)
        notifySuccess(t.reviewUpdated)
      } else {
        await submitProductReview(productId, payload)
        notifySuccess(t.ratingPublished)
      }
      await onSaved()
    } catch (err) {
      notifyError(err, t.couldNotSaveReview)
    } finally {
      setSubmitting(false)
    }
  }
  return (
    <View style={{ borderRadius: 12, borderWidth: 1, borderColor: isDark ? "#27272a" : "#e4e4e7", backgroundColor: isDark ? "#09090b" : "#ffffff", padding: 20 }}>
      <AppText size={14} weight="semibold">
        {isUpdate ? t.editYourRating : t.leaveRating}
      </AppText>
      <AppText size={12} muted style={{ marginTop: 4 }}>
        {t.ratingHint}
      </AppText>
      <View style={{ marginTop: 16 }}>
        <StarPicker value={rating} onChange={setRating} disabled={submitting} />
      </View>
      <Input value={body} onChangeText={setBody} placeholder={t.commentOptional} multiline editable={!submitting} style={{ marginTop: 16, minHeight: 96, textAlignVertical: "top" }} />
      <View style={{ marginTop: 16, flexDirection: "row" }}>
        <Button variant="auth" label={submitting ? t.saving : isUpdate ? t.updateReview : t.publishReview} disabled={submitting} onPress={() => void submit()} />
      </View>
    </View>
  )
}

function CommentNode({ productId, reviewId, comment, depth, onChanged }: { productId: number; reviewId: number; comment: ReviewComment; depth: number; onChanged: () => Promise<void> }) {
  const { colors } = useAppTheme()
  const { isAuthenticated } = useAuth()
  const [replying, setReplying] = useState(false)
  const [reply, setReply] = useState("")
  const [editing, setEditing] = useState(false)
  const [edit, setEdit] = useState(comment.body)
  return (
    <View style={{ marginLeft: depth > 0 ? 16 : 0, borderLeftWidth: depth > 0 ? 1 : 0, borderLeftColor: colors.border, paddingLeft: depth > 0 ? 12 : 0, gap: 6 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <AppText size={13} weight="semibold" style={{ flex: 1 }}>
          {comment.author.name}
        </AppText>
        <LikeButton count={comment.like_count} liked={comment.liked_by_viewer} onToggle={() => toggleProductReviewCommentLike(productId, reviewId, comment.id)} />
      </View>
      {editing ? (
        <View style={{ gap: 6 }}>
          <Input value={edit} onChangeText={setEdit} multiline />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button size="sm" label={t.save} onPress={async () => { try { await updateReviewComment(productId, reviewId, comment.id, edit.trim()); setEditing(false); await onChanged() } catch (err) { notifyError(err) } }} />
            <Button size="sm" variant="outline" label={t.cancel} onPress={() => setEditing(false)} />
          </View>
        </View>
      ) : (
        <AppText size={14} color={colors.neutral700}>
          {comment.body}
        </AppText>
      )}
      <View style={{ flexDirection: "row", gap: 12 }}>
        {isAuthenticated ? <AppText size={12} weight="medium" color={colors.primary} onPress={() => setReplying((v) => !v)}>{t.reply}</AppText> : null}
        {comment.can_edit ? <AppText size={12} muted onPress={() => setEditing(true)}>{t.edit}</AppText> : null}
        {comment.can_delete ? (
          <AppText size={12} color={colors.destructive} onPress={() => confirmDelete(async () => { try { await deleteReviewComment(productId, reviewId, comment.id); await onChanged() } catch (err) { notifyError(err, t.couldNotDelete) } })}>
            {t.delete}
          </AppText>
        ) : null}
      </View>
      {replying ? (
        <View style={{ gap: 6 }}>
          <Input value={reply} onChangeText={setReply} placeholder={t.commentOnReview} multiline />
          <View style={{ flexDirection: "row" }}>
            <Button size="sm" label={t.addComment} disabled={!reply.trim()} onPress={async () => { try { await createReviewComment(productId, reviewId, { body: reply.trim(), parent_id: comment.id }); setReply(""); setReplying(false); await onChanged() } catch (err) { notifyError(err, t.couldNotPostComment) } }} />
          </View>
        </View>
      ) : null}
      {comment.replies.map((r) => (
        <CommentNode key={r.id} productId={productId} reviewId={reviewId} comment={r} depth={depth + 1} onChanged={onChanged} />
      ))}
    </View>
  )
}

export function ReviewCard({ productId, review, onChanged }: { productId: number; review: ProductReview; onChanged: (resyncForm?: boolean) => Promise<void> }) {
  const { isDark, colors } = useAppTheme()
  const { isAuthenticated } = useAuth()
  const [editing, setEditing] = useState(false)
  const [rating, setRating] = useState(review.rating)
  const [body, setBody] = useState(review.body)
  const [comment, setComment] = useState("")
  return (
    <View style={{ borderRadius: 12, borderWidth: 1, borderColor: isDark ? "#27272a" : "#e4e4e7", backgroundColor: isDark ? "#16161A" : "#ffffff", padding: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <AppText size={16} weight="semibold">
              {review.author.name}
            </AppText>
            <Star size={16} color={isDark ? "#22d3ee" : "#d97706"} fill={isDark ? "#22d3ee" : "#d97706"} />
            <AppText size={16} weight="semibold" color={isDark ? "#22d3ee" : "#d97706"}>
              {review.rating}
            </AppText>
          </View>
          <AppText size={12} muted>
            {new Date(review.created_at).toLocaleDateString("ru-RU")}
          </AppText>
        </View>
        <LikeButton count={review.like_count} liked={review.liked_by_viewer} onToggle={() => toggleProductReviewLike(productId, review.id)} />
      </View>
      {review.can_edit || review.can_delete ? (
        <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
          {review.can_edit ? <Button size="sm" variant="ghost" label={t.edit} leftIcon={<Pencil size={14} color={colors.foreground} />} onPress={() => setEditing(true)} /> : null}
          {review.can_delete ? (
            <Button size="sm" variant="ghost" textColor={colors.destructive} label={t.delete} leftIcon={<Trash2 size={14} color={colors.destructive} />} onPress={() => confirmDelete(async () => { try { await deleteProductReview(productId, review.id); await onChanged(true) } catch (err) { notifyError(err, t.couldNotDelete) } })} />
          ) : null}
        </View>
      ) : null}
      {editing ? (
        <View style={{ marginTop: 8, gap: 8 }}>
          <StarPicker value={rating} onChange={setRating} />
          <Input value={body} onChangeText={setBody} multiline style={{ minHeight: 80, textAlignVertical: "top" }} />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button size="sm" label={t.save} onPress={async () => { try { await updateProductReview(productId, review.id, { rating, body: body.trim() }); setEditing(false); await onChanged(true) } catch (err) { notifyError(err, t.couldNotSaveReview) } }} />
            <Button size="sm" variant="outline" label={t.cancel} onPress={() => setEditing(false)} />
          </View>
        </View>
      ) : review.body ? (
        <AppText size={14} color={isDark ? "#f4f4f5" : "#3f3f46"} style={{ marginTop: 8 }} lineHeight={22}>
          {review.body}
        </AppText>
      ) : null}
      {review.comments.length > 0 ? (
        <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: isDark ? "#27272a" : "#f4f4f5", paddingTop: 12, gap: 12 }}>
          {review.comments.map((c) => (
            <CommentNode key={c.id} productId={productId} reviewId={review.id} comment={c} depth={0} onChanged={() => onChanged(false)} />
          ))}
        </View>
      ) : null}
      {isAuthenticated ? (
        <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: isDark ? "#27272a" : "#f4f4f5", paddingTop: 12, gap: 8 }}>
          <Input value={comment} onChangeText={setComment} placeholder={t.commentOnReview} multiline />
          <View style={{ flexDirection: "row" }}>
            <Button size="sm" variant="outline" label={t.addComment} disabled={!comment.trim()} onPress={async () => { try { await createReviewComment(productId, review.id, { body: comment.trim(), parent_id: null }); setComment(""); await onChanged(false) } catch (err) { notifyError(err, t.couldNotPostComment) } }} />
          </View>
        </View>
      ) : null}
    </View>
  )
}
