export const criteriaMessages = {
  vi: {
    notFound: "Không tìm thấy tiêu chí",
    inUseCannotDelete:
      "Tiêu chí đang được sử dụng bởi sự kiện hoặc điểm rèn luyện nên không thể xóa",
    defaultPointsExceedMax: "Điểm mặc định không được vượt quá điểm tối đa",
    minPointsExceedMax: "Điểm tối thiểu không được vượt quá điểm tối đa",
  },
  en: {
    notFound: "Criteria not found",
    inUseCannotDelete: "Criteria is used by events or conduct scores and cannot be deleted",
    defaultPointsExceedMax: "defaultPoints must not exceed maxPoints",
    minPointsExceedMax: "minPoints must not exceed maxPoints",
  },
} as const;
