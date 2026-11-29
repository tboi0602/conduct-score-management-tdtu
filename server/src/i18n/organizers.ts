export const organizersMessages = {
  vi: {
    facultyNotExist: "Khoa không tồn tại",
    notFound: "Không tìm thấy đơn vị tổ chức",
    systemCannotModify: "Không thể chỉnh sửa đơn vị tổ chức hệ thống",
    cannotChangeParentInUse: "Không thể đổi đơn vị cha của đơn vị tổ chức đang được sử dụng",
    systemCannotDelete: "Không thể xóa đơn vị tổ chức hệ thống",
    usedByEvents: "Đơn vị tổ chức đang được sử dụng bởi sự kiện",
  },
  en: {
    facultyNotExist: "Faculty does not exist",
    notFound: "Organizing unit not found",
    systemCannotModify: "System organizing units cannot be modified",
    cannotChangeParentInUse: "Cannot change the parent of an organizing unit in use",
    systemCannotDelete: "System organizing units cannot be deleted",
    usedByEvents: "Organizing unit is used by events",
  },
} as const;
