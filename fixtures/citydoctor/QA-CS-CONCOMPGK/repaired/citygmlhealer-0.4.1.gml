<?xml version="1.0" encoding="utf-8"?>
<CityModel xmlns="http://www.opengis.net/citygml/1.0" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:trans="http://www.opengis.net/citygml/transportation/1.0" xmlns:wtr="http://www.opengis.net/citygml/waterbody/1.0" xmlns:gml="http://www.opengis.net/gml" xmlns:smil20lang="http://www.w3.org/2001/SMIL20/Language" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:grp="http://www.opengis.net/citygml/cityobjectgroup/1.0" xmlns:luse="http://www.opengis.net/citygml/landuse/1.0" xmlns:frn="http://www.opengis.net/citygml/cityfurniture/1.0" xmlns:app="http://www.opengis.net/citygml/appearance/1.0" xmlns:tex="http://www.opengis.net/citygml/texturedsurface/1.0" xmlns:smil20="http://www.w3.org/2001/SMIL20/" xmlns:xAL="urn:oasis:names:tc:ciq:xsdschema:xAL:2.0" xmlns:bldg="http://www.opengis.net/citygml/building/1.0" xmlns:dem="http://www.opengis.net/citygml/relief/1.0" xmlns:veg="http://www.opengis.net/citygml/vegetation/1.0" xmlns:gen="http://www.opengis.net/citygml/generics/1.0" xsi:schemaLocation="http://www.opengis.net/citygml/landuse/1.0 http://schemas.opengis.net/citygml/landuse/1.0/landUse.xsd http://www.opengis.net/citygml/cityfurniture/1.0 http://schemas.opengis.net/citygml/cityfurniture/1.0/cityFurniture.xsd http://www.opengis.net/citygml/appearance/1.0 http://schemas.opengis.net/citygml/appearance/1.0/appearance.xsd http://www.opengis.net/citygml/texturedsurface/1.0 http://schemas.opengis.net/citygml/texturedsurface/1.0/texturedSurface.xsd http://www.opengis.net/citygml/transportation/1.0 http://schemas.opengis.net/citygml/transportation/1.0/transportation.xsd http://www.opengis.net/citygml/waterbody/1.0 http://schemas.opengis.net/citygml/waterbody/1.0/waterBody.xsd http://www.opengis.net/citygml/building/1.0 http://schemas.opengis.net/citygml/building/1.0/building.xsd http://www.opengis.net/citygml/relief/1.0 http://schemas.opengis.net/citygml/relief/1.0/relief.xsd http://www.opengis.net/citygml/vegetation/1.0 http://schemas.opengis.net/citygml/vegetation/1.0/vegetation.xsd http://www.opengis.net/citygml/cityobjectgroup/1.0 http://schemas.opengis.net/citygml/cityobjectgroup/1.0/cityObjectGroup.xsd http://www.opengis.net/citygml/generics/1.0 http://schemas.opengis.net/citygml/generics/1.0/generics.xsd">

	<!-- 
       Wagner, 28.09.2011
       2 unconnected simple buildings with saddle roof
	   modelled as one bldg:Buiding
	   Coordinates according to Gauss-Krueger, Zone 3
  -->

	<cityObjectMember xmlns="http://www.opengis.net/citygml/1.0">
		<bldg:Building gml:id="Example-C-LR-1" xmlns:bldg="http://www.opengis.net/citygml/building/1.0" xmlns:gml="http://www.opengis.net/gml">
			<creationDate>2010-12-22</creationDate>
			<bldg:lod1Solid>
				<gml:Solid>
					<!-- second component -->
					<gml:exterior>
						<gml:CompositeSurface>
							<gml:surfaceMember>
								<gml:Polygon gml:id="p_w_1">
									<gml:exterior>
										<gml:LinearRing>
											<gml:posList>
												3456835.73 5430511.00 115.22
												3456840.23 5430511.00 115.22
												3456840.23 5430511.00 119.47
												3456837.98 5430511.00 120.97
												3456835.73 5430511.00 119.47
												3456835.73 5430511.00 115.22
											</gml:posList>
										</gml:LinearRing>
									</gml:exterior>
								</gml:Polygon>
							</gml:surfaceMember>
							<gml:surfaceMember>
								<gml:Polygon gml:id="p_w_2">
									<gml:exterior>
										<gml:LinearRing>
											<gml:posList>
												3456840.23 5430511.00 115.22
												3456840.23 5430516.00 115.22
												3456840.23 5430516.00 119.47
												3456840.23 5430511.00 119.47
												3456840.23 5430511.00 115.22
											</gml:posList>
										</gml:LinearRing>
									</gml:exterior>
								</gml:Polygon>
							</gml:surfaceMember>        
							<gml:surfaceMember>
								<gml:Polygon gml:id="p_w_3">
									<gml:exterior>
										<gml:LinearRing>
											<gml:posList>
												3456840.23 5430516.00 115.22
												3456835.73 5430516.00 115.22
												3456835.73 5430516.00 119.47
												3456837.98 5430516.00 120.97
												3456840.23 5430516.00 119.47
												3456840.23 5430516.00 115.22
											</gml:posList>
										</gml:LinearRing>
									</gml:exterior>
								</gml:Polygon>
							</gml:surfaceMember>        
							<gml:surfaceMember>
								<gml:Polygon gml:id="p_w_4">
									<gml:exterior>
										<gml:LinearRing>
											<gml:posList>
												3456835.73 5430516.00 115.22
												3456835.73 5430511.00 115.22
												3456835.73 5430511.00 119.47
												3456835.73 5430516.00 115.22
											</gml:posList>
										</gml:LinearRing>
									</gml:exterior>
								</gml:Polygon>
							</gml:surfaceMember>        
							<gml:surfaceMember>
								<gml:Polygon gml:id="p_w_5">
									<gml:exterior>
										<gml:LinearRing>
											<gml:posList>
												3456835.73 5430516.00 115.22
												3456835.73 5430511.00 119.47
												3456835.73 5430516.00 119.47
												3456835.73 5430516.00 115.22
											</gml:posList>
										</gml:LinearRing>
									</gml:exterior>
								</gml:Polygon>
							</gml:surfaceMember>

							<gml:surfaceMember>
								<gml:Polygon gml:id="p_g_1">
									<gml:exterior>
										<gml:LinearRing>
											<gml:posList>
												3456835.73 5430511.00 115.22
												3456835.73 5430516.00 115.22
												3456840.23 5430516.00 115.22
												3456840.23 5430511.00 115.22
												3456835.73 5430511.00 115.22
											</gml:posList>
										</gml:LinearRing>
									</gml:exterior>
								</gml:Polygon>
							</gml:surfaceMember>        
							<gml:surfaceMember>
								<gml:Polygon gml:id="p_r_1">
									<gml:exterior>
										<gml:LinearRing>
											<gml:posList>
												3456835.73 5430511.00 119.47
												3456837.98 5430511.00 120.97
												3456837.98 5430516.00 120.97
												3456835.73 5430516.00 119.47
												3456835.73 5430511.00 119.47
											</gml:posList>
										</gml:LinearRing>
									</gml:exterior>
								</gml:Polygon>
							</gml:surfaceMember>        
							<gml:surfaceMember>
								<gml:Polygon gml:id="p_r_3">
									<gml:exterior>
										<gml:LinearRing>
											<gml:posList>
												3456840.23 5430516.00 119.47
												3456837.98 5430516.00 120.97
												3456837.98 5430511.00 120.97
												3456840.23 5430511.00 119.47
												3456840.23 5430516.00 119.47
											</gml:posList>
										</gml:LinearRing>
									</gml:exterior>
								</gml:Polygon>
							</gml:surfaceMember>        

							<!-- second component -->


							<gml:surfaceMember>
								<gml:Polygon gml:id="p_w_1a">
									<gml:exterior>
										<gml:LinearRing>
											<gml:posList>
												3456845.73 5430511.00 115.22
												3456850.23 5430511.00 115.22
												3456850.23 5430511.00 119.47
												3456847.98 5430511.00 120.97
												3456845.73 5430511.00 119.47
												3456845.73 5430511.00 115.22
											</gml:posList>
										</gml:LinearRing>
									</gml:exterior>
								</gml:Polygon>
							</gml:surfaceMember>
							<gml:surfaceMember>
								<gml:Polygon gml:id="p_w_2a">
									<gml:exterior>
										<gml:LinearRing>
											<gml:posList>
												3456850.23 5430511.00 115.22
												3456850.23 5430516.00 115.22
												3456850.23 5430516.00 119.47
												3456850.23 5430511.00 119.47
												3456850.23 5430511.00 115.22
											</gml:posList>
										</gml:LinearRing>
									</gml:exterior>
								</gml:Polygon>
							</gml:surfaceMember>        
							<gml:surfaceMember>
								<gml:Polygon gml:id="p_w_3a">
									<gml:exterior>
										<gml:LinearRing>
											<gml:posList>
												3456850.23 5430516.00 115.22
												3456845.73 5430516.00 115.22
												3456845.73 5430516.00 119.47
												3456847.98 5430516.00 120.97
												3456850.23 5430516.00 119.47
												3456850.23 5430516.00 115.22
											</gml:posList>
										</gml:LinearRing>
									</gml:exterior>
								</gml:Polygon>
							</gml:surfaceMember>        
							<gml:surfaceMember>
								<gml:Polygon gml:id="p_w_4a">
									<gml:exterior>
										<gml:LinearRing>
											<gml:posList>
												3456845.73 5430516.00 115.22
												3456845.73 5430511.00 115.22
												3456845.73 5430511.00 119.47
												3456845.73 5430516.00 115.22
											</gml:posList>
										</gml:LinearRing>
									</gml:exterior>
								</gml:Polygon>
							</gml:surfaceMember>        
							<gml:surfaceMember>
								<gml:Polygon gml:id="p_w_5a">
									<gml:exterior>
										<gml:LinearRing>
											<gml:posList>
												3456845.73 5430516.00 115.22
												3456845.73 5430511.00 119.47
												3456845.73 5430516.00 119.47
												3456845.73 5430516.00 115.22
											</gml:posList>
										</gml:LinearRing>
									</gml:exterior>
								</gml:Polygon>
							</gml:surfaceMember>

							<gml:surfaceMember>
								<gml:Polygon gml:id="p_g_1a">
									<gml:exterior>
										<gml:LinearRing>
											<gml:posList>
												3456845.73 5430511.00 115.22
												3456845.73 5430516.00 115.22
												3456850.23 5430516.00 115.22
												3456850.23 5430511.00 115.22
												3456845.73 5430511.00 115.22
											</gml:posList>
										</gml:LinearRing>
									</gml:exterior>
								</gml:Polygon>
							</gml:surfaceMember>        
							<gml:surfaceMember>
								<gml:Polygon gml:id="p_r_1a">
									<gml:exterior>
										<gml:LinearRing>
											<gml:posList>
												3456845.73 5430511.00 119.47
												3456847.98 5430511.00 120.97
												3456847.98 5430516.00 120.97
												3456845.73 5430516.00 119.47
												3456845.73 5430511.00 119.47
											</gml:posList>
										</gml:LinearRing>
									</gml:exterior>
								</gml:Polygon>
							</gml:surfaceMember>        
							<gml:surfaceMember>
								<gml:Polygon gml:id="p_r_3a">
									<gml:exterior>
										<gml:LinearRing>
											<gml:posList>
												3456850.23 5430516.00 119.47
												3456847.98 5430516.00 120.97
												3456847.98 5430511.00 120.97
												3456850.23 5430511.00 119.47
												3456850.23 5430516.00 119.47
											</gml:posList>
										</gml:LinearRing>
									</gml:exterior>
								</gml:Polygon>
							</gml:surfaceMember>        
						</gml:CompositeSurface>
					</gml:exterior>
				</gml:Solid>
			</bldg:lod1Solid>
		</bldg:Building>

	</cityObjectMember>

</CityModel>