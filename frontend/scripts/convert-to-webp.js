const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// 图片目录
const directories = [
  './public/assets/role-portraits',
  './public/assets/default-portraits'
];

// 转换配置
const webpOptions = {
  quality: 85,
  effort: 6,
  lossless: false
};

// 批量转换PNG到WebP
async function convertPngToWebp(directory) {
  const files = fs.readdirSync(directory);
  const pngFiles = files.filter(file => file.endsWith('.png'));
  
  console.log(`📁 Processing directory: ${directory}`);
  console.log(`Found ${pngFiles.length} PNG files`);
  
  for (const file of pngFiles) {
    const inputPath = path.join(directory, file);
    const outputPath = path.join(directory, file.replace('.png', '.webp'));
    
    try {
      const metadata = await sharp(inputPath).metadata();
      console.log(`Converting ${file} (${metadata.width}x${metadata.height}, ${Math.round(metadata.size / 1024)}KB)`);
      
      await sharp(inputPath)
        .webp(webpOptions)
        .toFile(outputPath);
      
      const outputStats = fs.statSync(outputPath);
      const reduction = Math.round((1 - outputStats.size / metadata.size) * 100);
      console.log(`✅ Created ${file.replace('.png', '.webp')} (${Math.round(outputStats.size / 1024)}KB, ${reduction}% smaller)`);
    } catch (error) {
      console.error(`❌ Failed to convert ${file}:`, error.message);
    }
  }
}

// 执行转换
async function main() {
  console.log('🚀 Starting PNG to WebP conversion...\n');
  
  let totalOriginal = 0;
  let totalWebP = 0;
  
  for (const directory of directories) {
    if (fs.existsSync(directory)) {
      await convertPngToWebp(directory);
    } else {
      console.log(`⚠️  Directory not found: ${directory}`);
    }
  }
  
  console.log('\n✨ Conversion completed!');
}

main().catch(console.error);