namespace Tether2._0.Services
{

    public interface IFileUploadService
    {
        Task<string> UploadProfilePictureAsync(IFormFile file, int userId);
        Task<bool> DeleteProfilePictureAsync(string fileName);
        Task<string> UploadServerHeroImageAsync(IFormFile file, int serverId);
        Task<string> UploadServerIconImageAsync(IFormFile file, int serverId);
        Task<bool> DeleteServerImageAsync(string fileName);
    }

    public class FileUploadService : IFileUploadService
    {
        private readonly IWebHostEnvironment _environment;
        private readonly string _profilePicturesPath;
        private readonly string _serverImagesPath;

        public FileUploadService(IWebHostEnvironment environment)
        {
            _environment = environment;
            
            // Handle case where WebRootPath is null (no wwwroot folder configured)
            string webRootPath = _environment.WebRootPath;
            if (string.IsNullOrEmpty(webRootPath))
            {
                // Fallback: Create wwwroot directory in ContentRootPath if it doesn't exist
                webRootPath = Path.Combine(_environment.ContentRootPath, "wwwroot");
                if (!Directory.Exists(webRootPath))
                {
                    Directory.CreateDirectory(webRootPath);
                    Console.WriteLine($"[FILE SERVICE] Created wwwroot directory at: {webRootPath}");
                }
            }

            _profilePicturesPath = Path.Combine(webRootPath, "uploads", "profile-pictures");
            _serverImagesPath = Path.Combine(webRootPath, "uploads", "server-images");

            // Create profile pictures directory if it doesn't exist
            if (!Directory.Exists(_profilePicturesPath))
            {
                Directory.CreateDirectory(_profilePicturesPath);
                Console.WriteLine($"[FILE SERVICE] Created profile pictures directory at: {_profilePicturesPath}");
            }

            // Create server images directory if it doesn't exist
            if (!Directory.Exists(_serverImagesPath))
            {
                Directory.CreateDirectory(_serverImagesPath);
                Console.WriteLine($"[FILE SERVICE] Created server images directory at: {_serverImagesPath}");
            }
        }

        public async Task<string> UploadProfilePictureAsync(IFormFile file, int userId)
        {
            if (file == null || file.Length == 0) 
                throw new ArgumentException("no file found");

            // Validate that the file has a name
            if (string.IsNullOrEmpty(file.FileName))
                throw new ArgumentException("File must have a valid filename");

            // first validate extension type
            var allowedExtensions = new List<string> { ".jpg", ".jpeg", ".png", ".gif" };
            var fileExtension = Path.GetExtension(file.FileName).ToLowerInvariant(); // disregards cultural casing

            if (string.IsNullOrEmpty(fileExtension))
                throw new ArgumentException("File must have a valid extension");

            if (!allowedExtensions.Contains(fileExtension))
                throw new ArgumentException("Invalid file type. We only accept JPG, PNG, and GIF files");

            // 1024 refers to 2^10 (a single kilobyte). 1024*1024 = a megabyte.
            // we do this because its more readable and easier to manage.
            if (file.Length > 5 * 1024 * 1024)
                throw new ArgumentException("file is too large! file must be smaller than 5MB");

            var fileName = $"user-{userId}-{DateTime.Now.Ticks}{fileExtension}";
            var filePath = Path.Combine(_profilePicturesPath, fileName);

            // save the new file
            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            // return URL path to be saved in postgres DB
            return $"/uploads/profile-pictures/{fileName}";
        }

        public async Task<string> UploadServerHeroImageAsync(IFormFile file, int serverId)
        {
            if (file == null || file.Length == 0) 
                throw new ArgumentException("No file found");

            // Validate that the file has a name
            if (string.IsNullOrEmpty(file.FileName))
                throw new ArgumentException("File must have a valid filename");

            // Validate extension type
            var allowedExtensions = new List<string> { ".jpg", ".jpeg", ".png", ".gif" };
            var fileExtension = Path.GetExtension(file.FileName).ToLowerInvariant();

            if (string.IsNullOrEmpty(fileExtension))
                throw new ArgumentException("File must have a valid extension");

            if (!allowedExtensions.Contains(fileExtension))
                throw new ArgumentException("Invalid file type. We only accept JPG, PNG, and GIF files");

            // 10MB limit for hero images (larger than profile pictures)
            if (file.Length > 10 * 1024 * 1024)
                throw new ArgumentException("File is too large! File must be smaller than 10MB");

            var fileName = $"server-{serverId}-hero-{DateTime.Now.Ticks}{fileExtension}";
            var filePath = Path.Combine(_serverImagesPath, fileName);

            // Save the new file
            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            // Return URL path to be saved in postgres DB
            return $"/uploads/server-images/{fileName}";
        }

        public async Task<string> UploadServerIconImageAsync(IFormFile file, int serverId)
        {
            if (file == null || file.Length == 0) 
                throw new ArgumentException("No file found");

            // Validate that the file has a name
            if (string.IsNullOrEmpty(file.FileName))
                throw new ArgumentException("File must have a valid filename");

            // Validate extension type
            var allowedExtensions = new List<string> { ".jpg", ".jpeg", ".png", ".gif" };
            var fileExtension = Path.GetExtension(file.FileName).ToLowerInvariant();

            if (string.IsNullOrEmpty(fileExtension))
                throw new ArgumentException("File must have a valid extension");

            if (!allowedExtensions.Contains(fileExtension))
                throw new ArgumentException("Invalid file type. We only accept JPG, PNG, and GIF files");

            // 5MB limit for server icons
            if (file.Length > 5 * 1024 * 1024)
                throw new ArgumentException("File is too large! File must be smaller than 5MB");

            var fileName = $"server-{serverId}-icon-{DateTime.Now.Ticks}{fileExtension}";
            var filePath = Path.Combine(_serverImagesPath, fileName);

            // Save the new file
            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            // Return URL path to be saved in postgres DB
            return $"/uploads/server-images/{fileName}";
        }

        public async Task<bool> DeleteProfilePictureAsync(string fileName)
        {
            return await DeleteFileAsync(fileName, _profilePicturesPath);
        }

        public async Task<bool> DeleteServerImageAsync(string fileName)
        {
            return await DeleteFileAsync(fileName, _serverImagesPath);
        }

        private async Task<bool> DeleteFileAsync(string fileName, string directoryPath)
        {
            try
            {
                // Handle null or empty fileName early
                if (string.IsNullOrEmpty(fileName))
                    return false;

                // if full URL path is provided, extract the filename from the URL
                if (fileName.Contains("/"))
                {
                    fileName = Path.GetFileName(fileName);
                    
                    // Path.GetFileName can return null/empty for invalid paths, check again
                    if (string.IsNullOrEmpty(fileName))
                        return false;
                }

                var filePath = Path.Combine(directoryPath, fileName);

                if (File.Exists(filePath))
                {
                    await Task.Run(() => File.Delete(filePath));
                    return true;
                }

                return false;
            }
            catch (Exception ex)
            {
                // Log the exception for debugging
                Console.WriteLine($"[FILE DELETE ERROR] Failed to delete file '{fileName}': {ex.Message}");
                return false;
            }
        }
    }
}
