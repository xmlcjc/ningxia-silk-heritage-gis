<template>
  <span class="photo-caption">
    <span>{{ photo.title }}</span>
    <a :href="photo.source" target="_blank" rel="noopener noreferrer"
      :aria-label="`查看《${photo.title}》的图片来源 · ${photo.publisher}`">
      {{ photo.publisher }} <span aria-hidden="true">↗</span>
    </a>
    <span v-if="photo.credit">{{ photo.credit }}</span>
  </span>
</template>

<script setup>
defineProps({ photo: { type: Object, required: true } })
</script>

<style scoped>
.photo-caption {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.1em 0.85em;
  line-height: 1.7;
}
.photo-caption a {
  color: var(--photo-link, var(--color-primary));
  text-decoration: underline;
  text-underline-offset: 3px;
}
</style>
