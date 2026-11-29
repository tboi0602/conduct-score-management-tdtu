export const systemMessages = {
  vi: {
    internalError: "Lỗi hệ thống nội bộ",
    unauthorized: "Bạn cần đăng nhập để tiếp tục",
    forbidden: "Bạn không có quyền thực hiện thao tác này",
    notFound: "Không tìm thấy dữ liệu yêu cầu",
    validationError: "Dữ liệu gửi lên không hợp lệ",
    rateLimitExceeded: "Bạn thao tác quá nhanh, vui lòng thử lại sau",
  },
  en: {
    internalError: "Internal Server Error",
    unauthorized: "Authentication is required",
    forbidden: "You do not have permission to perform this action",
    notFound: "Requested resource was not found",
    validationError: "Invalid request data",
    rateLimitExceeded: "Too many requests, please try again later",
  },
} as const;
