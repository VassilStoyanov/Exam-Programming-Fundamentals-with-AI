const responseSliders = document.querySelectorAll(".range-input");

responseSliders.forEach((slider) => {
  const output = slider.closest(".slider-control").querySelector("output");

  const updateSliderDisplay = () => {
    const min = Number(slider.min);
    const max = Number(slider.max);
    const value = Number(slider.value);
    const progress = ((value - min) / (max - min)) * 100;

    output.value = `${value}%`;
    output.textContent = `${value}%`;
    slider.style.setProperty("--range-progress", `${progress}%`);
  };

  slider.addEventListener("input", updateSliderDisplay);
  updateSliderDisplay();
});
