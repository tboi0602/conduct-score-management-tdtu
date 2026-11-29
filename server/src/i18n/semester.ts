export const semesterMessages = {
  vi: {
    yearRange: "Năm học phải nằm trong khoảng từ 2000 đến 2100",
    invalidDates: "Ngày bắt đầu hoặc kết thúc học kỳ không hợp lệ",
    endDateBeforeStartDate: "Ngày kết thúc không được trước ngày bắt đầu",
    notFound: "Không tìm thấy học kỳ",
    inUseCannotDelete: "Học kỳ đang được sử dụng và không thể xóa",
  },
  en: {
    yearRange: "year must be between 2000 and 2100",
    invalidDates: "Semester dates are invalid",
    endDateBeforeStartDate: "endDate must not be before startDate",
    notFound: "Semester not found",
    inUseCannotDelete: "Semester is in use and cannot be deleted",
  },
} as const;
