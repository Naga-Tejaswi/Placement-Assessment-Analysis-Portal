import fs from 'fs';
import path from 'path';
import UploadedFile from '../models/UploadedFile.js';

const uploadsFolder = path.join(process.cwd(), 'uploads');

export const saveUploadMetadata = async ({ originalName, fileName, path: filePath, size, mimeType, uploadedBy }) => {
  const file = new UploadedFile({
    originalName,
    fileName,
    path: filePath,
    size,
    mimeType,
    uploadedBy,
  });
  return file.save();
};

export const listUploadedFiles = async () => {
  return UploadedFile.find().populate('uploadedBy', 'name email').sort({ uploadedAt: -1 });
};

export const deleteUploadById = async (id) => {
  const file = await UploadedFile.findById(id);
  if (!file) {
    throw new Error('File not found');
  }

  const absolutePath = path.resolve(file.path);
  if (fs.existsSync(absolutePath)) {
    fs.unlinkSync(absolutePath);
  }

  return UploadedFile.findByIdAndDelete(id);
};
