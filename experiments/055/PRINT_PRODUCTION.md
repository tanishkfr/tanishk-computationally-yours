# O · Print production

The four masters are intended for **A2 portrait, 420 × 594 mm**. Each is a lossless opaque RGB PNG at 4961 × 7016 pixels with 300 PPI metadata and an embedded sRGB ICC profile.

## Print the test sheet first

Use the intended printer, paper and ink settings. Print the A4 landscape [test sheet](evidence/final/O-055-print-test-A4.pdf) at **100% actual size** and measure the 50 mm line. Each crop is a direct 480 × 480 pixel cut from the indicated A2 master and measures 40.64 mm per side on paper. For the full prints, set the image to 420 × 594 mm and disable fit-to-page and automatic borderless expansion. Use a larger sheet and trim if the printer cannot image the intended area on A2 stock. [Adobe page sizing guidance](https://helpx.adobe.com/acrobat/desktop/print-documents/set-up-and-print-pdfs/page-size.html)

Keep the embedded sRGB profile in the files. Ask the print shop to handle color conversion for its printer, paper and ink combination. If converting for a specified workflow, use the shop’s destination ICC profile and confirm its conversion settings with the operator. Disable automatic sharpening, contrast, saturation, and photo enhancement in the driver or print workflow. [Adobe color management guidance](https://helpx.adobe.com/in/acrobat/desktop/print-documents/color-print-quality/color-manage-composite.html)

## Judge the physical proof

- Compare saturated magenta, cyan and turquoise with a color-managed reference. Check for hue shifts, lost separation or clipping where the paper and ink cannot reproduce the source color.
- Compare the black opening with the recessed red pigment. Check that the printer’s black remains even and that near-black detail around the rim stays visible. Let the printer profile manage black ink and total ink for the paper.
- Check the copper and gold flecks for broken marks or halos. Compare the broad orange and warm-texture crops for grain separation. Inspect at normal viewing distance and under closer viewing in the intended light.

The [verification manifest](evidence/final/print-exports.json) covers the digital rasters, and the [test-sheet manifest](evidence/final/print-test.json) verifies crop scale, color profile, and pixel fidelity. Approve the physical appearance from the printed test before the full A2 run.
