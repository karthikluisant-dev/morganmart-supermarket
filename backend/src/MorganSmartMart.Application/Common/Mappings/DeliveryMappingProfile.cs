using AutoMapper;
using MorganSmartMart.Application.DTOs.Delivery;
using MorganSmartMart.Domain.Entities;

namespace MorganSmartMart.Application.Common.Mappings;

public class DeliveryMappingProfile : Profile
{
    public DeliveryMappingProfile()
    {
        CreateMap<Rider, RiderDto>();
        CreateMap<CreateRiderDto, Rider>();
        CreateMap<UpdateRiderDto, Rider>();

        CreateMap<DeliveryStatusHistory, DeliveryStatusHistoryDto>();

        CreateMap<Delivery, DeliveryDto>()
            .ForMember(d => d.OrderNumber, o => o.MapFrom(s => s.Order != null ? s.Order.OrderNumber : null))
            .ForMember(d => d.OrderDate, o => o.MapFrom(s => s.Order != null ? s.Order.OrderDate : default))
            .ForMember(d => d.OrderTotal, o => o.MapFrom(s => s.Order != null ? s.Order.TotalAmount : 0m))
            .ForMember(d => d.CustomerId, o => o.MapFrom(s => s.Order != null ? s.Order.CustomerId : null))
            .ForMember(d => d.CustomerName, o => o.MapFrom(s => s.Order != null && s.Order.Customer != null ? s.Order.Customer.FullName : null))
            .ForMember(d => d.RiderName, o => o.MapFrom(s => s.Rider != null ? s.Rider.FullName : null))
            .ForMember(d => d.RiderPhone, o => o.MapFrom(s => s.Rider != null ? s.Rider.Phone : null))
            .ForMember(d => d.Items, o => o.MapFrom(s => s.Order != null ? s.Order.Items : null))
            .ForMember(d => d.History, o => o.MapFrom(s => s.History.OrderBy(h => h.ChangedAt)));
    }
}
