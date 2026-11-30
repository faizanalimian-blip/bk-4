// Velo API Reference: https://www.wix.com/velo/reference/api-overview/introduction

$w.onReady(function () {

	// Write your Javascript code here using the Velo framework API

	// Print hello world:
	// console.log("Hello world!");

	// Call functions on page elements, e.g.:
	// $w.onReady(() => {
  const tags = $w('#selectionTags1');
  let last = [];

  tags.onChange(() => {
    const cur = tags.selectedIndices;

    // clicked the already-selected tag -> clear all
    if (cur.length === 1 && last.length === 1 && cur[0] === last[0]) {
      tags.selectedIndices = [];
      last = [];
      return;
    }

    // otherwise keep only the last selected tag (single select)
    if (cur.length > 1) {
      tags.selectedIndices = [cur[cur.length - 1]];
      last = tags.selectedIndices;
      return;
    }

    last = cur; // 0 or 1 selected
  });
});
	// Click "Run", or Preview your site, to execute your code

});