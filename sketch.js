//todo:
/*
 * upload own image: https://editor.p5js.org/rjgilmour/sketches/uUPvCTZ2R // https://editor.p5js.org/amcc/sketches/_pnyek8kr
 * show thumbnail for big images
 * undo (array of operations on each frame)
 * clear image
 * clear all
 * add/remove frames
 * draw mask
 * preview shader
 * multiple frames of different images
 * load gifs and break apart
 */

let img;
let frames, frame;
let ts, hts;
let update;

let header = 48;
let num_frames = 2;
let frame_slider, effect_picker, effect_exe_btn, effect_slider;
let save_img_button, save_gif_btn;
let image_upload;

let canvas;
let framerate = 30;
var capturer = new CCapture({
  format: "webm",
  framerate,
  name: "glitch",
  quality: 100,
});

let file_uploader;

async function setup() {
  img = await loadImage("img.jpg");

  createCanvas(img.width, img.height+header);
  canvas = document.getElementById("defaultCanvas0");
  pixelDensity(1);
  frames = [];


  capturer.width = width;
  capturer.height = height;

  // ui
  frame_slider = createSlider(0, num_frames);
  frame_slider.size(80);
  frame_slider.changed(updateFrame);

  save_img_btn = createButton("Save Image");
  save_img_btn.position(0, 24);
  save_img_btn.mousePressed(saveImg);

  save_gif_btn = createButton("Save GIF");
  save_gif_btn.position(save_img_btn.width + 4, 24);
  save_gif_btn.mousePressed(saveGIF);

  image_upload = createFileInput(handleFile);
  image_upload.position(0, 24 + save_img_btn.height + 4);

  effect_exe_btn = createButton("Apply");
  effect_exe_btn.mousePressed(applyEffect);

  effect_picker = createSelect();
  effect_picker.option("None");
  effect_picker.option("Dither 2x2");
  effect_picker.option("Dither 4x4");
  effect_picker.option("Dither 8x8");
  effect_picker.option("TV scanlines");
  effect_picker.option("RGB offset");
  effect_picker.option("Box blur");
  effect_picker.option("Sepia");
  effect_picker.option("Grayscale");
  effect_picker.option("Pixel sort");

  effect_picker.selected("None");
  effect_picker.changed(updateEffect);

  effect_slider = createSlider(-1.0, 1.0, 0, 0.001);
  effect_slider.size(80);
  effect_slider.changed(updateEffect);

  resetAll();
}

// sigh, c/o claude
// Main handler: called when user selects a file
let uploadedImg;
async function handleFile(file) {
  // Check if the selected file is an image
  if (file.type === 'image') {
    try {
      // Step 1: Convert the file to a data URL (base64 string)
      const dataURL = await fileToDataURL(file.file);
      
      // Step 2: Load the data URL as a p5.Image
      uploadedImg = await loadImageAsync(dataURL);
      
      console.log('Image loaded successfully!');

    } catch (error) {
      console.error('Error loading image:', error);
    }
  } else {
    console.log('Please select an image file');
  }
}

// Helper function: Convert a File object to a data URL
// Returns a Promise that resolves with the data URL string
function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    // When reading is complete, resolve with the result
    reader.onload = (e) => {
      resolve(e.target.result);
    };
    
    // If there's an error, reject the promise
    reader.onerror = (error) => {
      reject(error);
    };
    
    // Start reading the file as a data URL
    reader.readAsDataURL(file);
  });
}

// Helper function: Convert p5's loadImage to work with async/await
// Returns a Promise that resolves with the p5.Image
function loadImageAsync(url) {
  return new Promise((resolve, reject) => {
    loadImage(
      url,
      // Success callback
      (_img) => {
        resolve(_img);

        img = _img;
        resetAll();

        /*
        for (let i = 0; i < frames.length; i++) {
          let g = createGraphics(img.width, img.height);
          g.image(img, 0, 0);
          frames[i].g = g;
        }
        update = true;
        resizeCanvas(img.width, img.height);
        */
      },
      // Failure callback
      (error) => {
        reject(error);
      }
    );
  });
}

function draw() {
  if (update) {
    background(0);
    image(frames[frame].g, 0, header);
    drawHeader();
    update = false;
  }
}

function drawHeader() {
  noStroke();
  fill(color(220, 220, 220, 60));
  rect(0, 0, width, header);

  fill(20);

  let txt = `Frame: [${frame}/${num_frames}]`;
  let tw = textWidth(txt);
  text(txt, 0, ts * 0.9);

  stroke(20);
  let x = tw + hts;
  frame_slider.position(x, 0);
  x += 90;
  line(x - 2, 2, x - 2, header - 2);
  x += 4;
  effect_exe_btn.position(x, 2);

  noStroke();
  txt = `${effect_slider.value()}`;
  tw = textWidth(txt);
  text(txt, x, 40);

  let off = max(tw, effect_exe_btn.width);

  x += off + 2;
  effect_picker.position(x, 2);

  effect_slider.position(x, 24);
}
function resetAll() {
  resizeCanvas(img.width, img.height+header);
  for (let i = frames.length - 1; i >= 0; i--) {
    frames[i].g.remove();
    // frames[i].g = null;
    frames[i].ops = [];
    // frames[i].mask.remove();
    // frames[i].mask = undefined;
  }
  frames = [];
  frame = 0;
  update = true;

  ts = 18;
  hts = ts / 2;
  textSize(ts);

  frame_slider.value(0);

  for (let i = 0; i <= num_frames; i++) {
    let g = createGraphics(width, height);
    g.image(img, 0, 0);
    frames.push({
      g: g,
      ops: [],
      mask: null,
    });
  }
}

function updateFrame() {
  frame = frame_slider.value();
  update = true;
}

function updateEffect() {
  let v = effect_picker.value();
  let ev = effect_slider.value();
  update = true;
}

function applyEffect() {
  let v = effect_picker.value();
  if (v.includes("Dither")) {
    let dither_fs = frames[frame].g.createFilterShader(dither_src);

    if (v == "Dither 2x2") dither_fs.setUniform("which", 0);
    else if (v == "Dither 4x4") dither_fs.setUniform("which", 1);
    else dither_fs.setUniform("which", 2);

    frames[frame].g.filter(dither_fs);
  }

  if (v == "TV scanlines") {
    let tv_fs = frames[frame].g.createFilterShader(tv_noise_src);
    tv_fs.setUniform("_noise", effect_slider.value());
    frames[frame].g.filter(tv_fs);
  }

  if (v == "RGB offset") {
    let rgb_fs = frames[frame].g.createFilterShader(rgb_src);
    rgb_fs.setUniform("_noise", effect_slider.value());
    frames[frame].g.filter(rgb_fs);
  }

  if (v == "Grayscale") {
    frames[frame].g.filter(frames[frame].g.createFilterShader(grayscale_src));
  }

  if (v == "Sharpen") {
    let box_fs = frames[frame].g.createFilterShader(sharpen_src);
    box_fs.setUniform("textureSize", [width, height]);
    // rgb_fs.setUniform("_noise", effect_slider.value());
    frames[frame].g.filter(box_fs);
  }
  if (v == "Sepia") {
    let sepia_fs = frames[frame].g.createFilterShader(sepia_src);
    sepia_fs.setUniform("textureSize", [width, height]);
    sepia_fs.setUniform("intensity", effect_slider.value());
    // rgb_fs.setUniform("_noise", effect_slider.value());
    frames[frame].g.filter(sepia_fs);
  }

  if (v == "Box blur") {
    let box_fs = frames[frame].g.createFilterShader(box_blur_src);
    box_fs.setUniform("textureSize", [width, height]);
    box_fs.setUniform("axis", 0);
    // rgb_fs.setUniform("_noise", effect_slider.value());
    frames[frame].g.filter(box_fs);
  }

  if (v == "Pixel sort") {
    let pixelsort_fs = frames[frame].g.createFilterShader(pixelsort_src);
    pixelsort_fs.setUniform("textureSize", [width, height]);
    pixelsort_fs.setUniform("axis", 0);
    // rgb_fs.setUniform("_noise", effect_slider.value());

    for (let _ = 0; _ < 100; _++) frames[frame].g.filter(pixelsort_fs);
  }
  update = true;
}

function saveImg() {
  frames[frame].g.save("glitch.png");
}

function saveGIF() {
  capturer.start();
  for (let f of frames) {
    clear();
    image(f.g, 0, 0);
    capturer.capture(canvas);
  }
  capturer.stop();
  capturer.save();

  update = true;
}

function keyPressed() {
  // console.log(keyCode);
  if (key == RIGHT_ARROW || keyCode == 39) frame++;
  if (key == LEFT_ARROW || keyCode == 37) frame--;

  frame = constrain(frame, 0, num_frames);
  frame_slider.value(frame);
  update = true;
}
