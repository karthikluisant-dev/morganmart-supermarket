using AutoMapper;
using MorganSmartMart.Application.DTOs.Brands;
using MorganSmartMart.Application.DTOs.Categories;
using MorganSmartMart.Application.DTOs.Products;
using MorganSmartMart.Application.DTOs.Subcategories;
using MorganSmartMart.Domain.Entities;

namespace MorganSmartMart.Application.Common.Mappings;

public class MappingProfile : Profile
{
    public MappingProfile()
    {
        CreateMap<Brand, BrandDto>();
        CreateMap<CreateBrandDto, Brand>();
        CreateMap<UpdateBrandDto, Brand>();

        CreateMap<Category, CategoryDto>();
        CreateMap<CreateCategoryDto, Category>();
        CreateMap<UpdateCategoryDto, Category>();

        CreateMap<Subcategory, SubcategoryDto>()
            .ForMember(d => d.CategoryName, o => o.MapFrom(s => s.Category != null ? s.Category.Name : null));
        CreateMap<CreateSubcategoryDto, Subcategory>();
        CreateMap<UpdateSubcategoryDto, Subcategory>();

        CreateMap<Product, ProductDto>()
            .ForMember(d => d.BrandName, o => o.MapFrom(s => s.Brand != null ? s.Brand.Name : null))
            .ForMember(d => d.SubcategoryName, o => o.MapFrom(s => s.Subcategory != null ? s.Subcategory.Name : null));
        CreateMap<CreateProductDto, Product>();
        CreateMap<UpdateProductDto, Product>();
    }
}
