<script>
// Provides the stored ID tags (name and comment) and a label lookup for views that show ID tags.
// Requires the ComponentState mixin.
export default {
  name: "IdTags",
  computed: {
    idTags() {
      return Object.values(this.getWildcardTopics("openWB/optional/rfid/tags/+")).filter(
        (tag) => tag !== undefined && tag !== null,
      );
    },
    sortedIdTags() {
      return [...this.idTags].sort((a, b) => this.compareIdTags(a, b));
    },
    idTagOptions() {
      return this.sortedIdTags.map((tag) => ({ value: tag.key, label: `${tag.name} (${tag.key})` }));
    },
  },
  mounted() {
    this.$root.doSubscribe(["openWB/optional/rfid/tags/+"]);
  },
  unmounted() {
    this.$root.doUnsubscribe(["openWB/optional/rfid/tags/+"]);
  },
  methods: {
    compareIdTags(a, b) {
      return (
        `${a.name} (${a.key})`.localeCompare(`${b.name} (${b.key})`, "de", { sensitivity: "base" }) ||
        a.key.localeCompare(b.key)
      );
    },
  },
};
</script>
