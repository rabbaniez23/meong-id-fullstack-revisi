<template>
  <main>
    <!-- Header -->
    <section class="page-header">
      <div class="container">
        <h1>Artikel & Sumber Informasi</h1>
        <p>
          Pelajari segala hal tentang perawatan, kesehatan, adopsi, dan kisah inspiratif
          seputar kucing kesayanganmu.
        </p>
      </div>
    </section>

    <!-- Daftar Artikel -->
    <section class="articles-section">
      <div class="container">
        <div class="articles-grid">

          <!-- LOOP DINAMIS DARI BACKEND -->
          <article
            v-for="a in articles"
            :key="a.id"
            class="article-card"
          >
            <img :src="a.image" />

            <div class="article-content">
              <h3>{{ a.title }}</h3>

             <p class="article-meta">
  {{ a.date }} • {{ a.readTime }}
</p>


              <p>
                {{ a.content.substring(0, 120) }}...
              </p>

              <RouterLink :to="`/articles/${a.id}`" class="btn btn-small">
                Baca Selengkapnya
              </RouterLink>

              <p class="source">Sumber: {{ a.source }}</p>
            </div>
          </article>

          <!-- Jika belum ada artikel -->
          <p v-if="articles.length === 0" style="grid-column: 1/-1; text-align:center;">
            Belum ada artikel.
          </p>

        </div>
      </div>
    </section>
  </main>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { RouterLink } from "vue-router";

const articles = ref([]);

onMounted(async () => {
  try {
    const res = await fetch("http://localhost:3000/articles");
    articles.value = await res.json();
  } catch (err) {
    console.error("Gagal mengambil artikel:", err);
  }
});
</script>
