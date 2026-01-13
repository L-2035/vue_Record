<template>
  <div class="phone-list">
    <h3>Uploaded Images</h3>
    <div class="image-thumbnails">
      <img
        v-for="(image, index) in images"
        :key="index"
        :src="image.url"
        alt="Uploaded Image"
        class="thumbnail"
      />
    </div>
    <div v-if="images.length === 0" class="no-images"> No images uploaded yet. </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps({
  images: {
    type: Array as () => Array<{ url: string }>,
    required: true
  }
})
</script>

<style scoped>
.phone-list {
  margin-top: 20px;
}

.image-thumbnails {
  display: flex;
  flex-wrap: wrap;
}

.thumbnail {
  width: 100px;
  height: 100px;
  object-fit: cover;
  margin-right: 10px;
  margin-bottom: 10px;
}

.no-images {
  color: #888;
}
</style>
