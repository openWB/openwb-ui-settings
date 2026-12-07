<template>
  <div class="display-theme-url">
    <openwb-base-text-input
      title="URL"
      required
      subtype="text"
      :model-value="displayTheme.configuration.url"
      @update:model-value="updateConfiguration($event, 'configuration.url')"
    >
      <template #help>
        Diese Adresse wird vom Display-Browser geöffnet, zum Beispiel die Oberfläche von evcc. Einzutragen ist die
        IP-Adresse des Servers mit Port, zum Beispiel "http://IP-Adresse-deines-evcc-Servers:7070". Namen wie evcc.local
        werden nicht unterstützt. Das Ziel muss sich im lokalen Netzwerk befinden. Die Seite wird eingebettet angezeigt,
        Weiterleitungen auf andere Adressen werden blockiert. Es sollten nur vertrauenswürdige Seiten eingebunden
        werden.
      </template>
    </openwb-base-text-input>
  </div>
</template>

<script>
import DisplayThemeConfigMixin from "../DisplayThemeConfigMixin.vue";

export default {
  name: "DisplayThemeUrl",
  mixins: [DisplayThemeConfigMixin],
};
</script>
