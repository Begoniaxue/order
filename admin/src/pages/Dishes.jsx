import React, { useState, useEffect } from 'react';
import {
  Table, Button, Modal, Form, Input, InputNumber, Select,
  Switch, Tag, message, Space, Popconfirm, Image, InputNumber as AntInputNumber
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, StarOutlined, StarFilled } from '@ant-design/icons';
import request from '../utils/request';

const { Option } = Select;
const { TextArea } = Input;

function Dishes() {
  const [dishes, setDishes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingDish, setEditingDish] = useState(null);
  const [loading, setLoading] = useState(false);
  const [specs, setSpecs] = useState([]);
  const [form] = Form.useForm();

  useEffect(() => {
    loadDishes();
    loadCategories();
  }, []);

  const loadDishes = async () => {
    try {
      const response = await request.get('/dishes');
      setDishes(response.data);
    } catch (error) {
      console.error('加载菜品失败:', error);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await request.get('/categories?status=active');
      setCategories(response.data);
    } catch (error) {
      console.error('加载分类失败:', error);
    }
  };

  const handleAdd = () => {
    setEditingDish(null);
    setSpecs([]);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record) => {
    setEditingDish(record);
    setSpecs(record.specs || []);
    form.setFieldsValue({
      ...record,
      tags: record.tags?.join(',') || ''
    });
    setModalVisible(true);
  };

  const handleDelete = async (id) => {
    try {
      await request.delete(`/dishes/${id}`);
      message.success('删除成功');
      loadDishes();
    } catch (error) {
      console.error('删除失败:', error);
    }
  };

  const handleSubmit = async (values) => {
    setLoading(true);
    try {
      const dishData = {
        ...values,
        tags: values.tags ? values.tags.split(',').map(t => t.trim()).filter(t => t) : [],
        specs: specs
      };

      if (editingDish) {
        await request.put(`/dishes/${editingDish._id}`, dishData);
        message.success('修改成功');
      } else {
        await request.post('/dishes', dishData);
        message.success('添加成功');
      }
      setModalVisible(false);
      loadDishes();
    } catch (error) {
      console.error('提交失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (record, newStatus) => {
    try {
      await request.put(`/dishes/${record._id}`, { status: newStatus });
      message.success('状态已更新');
      loadDishes();
    } catch (error) {
      console.error('更新状态失败:', error);
    }
  };

  const handleToggleRecommend = async (record) => {
    try {
      await request.put(`/dishes/${record._id}`, { isRecommended: !record.isRecommended });
      message.success(record.isRecommended ? '已取消推荐' : '已设为推荐');
      loadDishes();
    } catch (error) {
      console.error('更新推荐状态失败:', error);
    }
  };

  const addSpec = () => {
    setSpecs([...specs, { name: '', price: 0, stock: 999 }]);
  };

  const removeSpec = (index) => {
    const newSpecs = [...specs];
    newSpecs.splice(index, 1);
    setSpecs(newSpecs);
  };

  const updateSpec = (index, field, value) => {
    const newSpecs = [...specs];
    newSpecs[index][field] = value;
    setSpecs(newSpecs);
  };

  const getStatusColor = (status) => {
    const colors = {
      on: 'green',
      off: 'default',
      sold_out: 'red'
    };
    return colors[status] || 'default';
  };

  const getStatusText = (status) => {
    const texts = {
      on: '上架',
      off: '下架',
      sold_out: '售罄'
    };
    return texts[status] || status;
  };

  const columns = [
    {
      title: '菜品图片',
      dataIndex: 'image',
      key: 'image',
      width: 100,
      render: (image) => (
        <Image
          src={image || 'https://via.placeholder.com/60'}
          alt="菜品图片"
          width={60}
          height={60}
          style={{ borderRadius: 4, objectFit: 'cover' }}
        />
      ),
    },
    {
      title: '菜品名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '分类',
      dataIndex: 'categoryId',
      key: 'categoryId',
      render: (_, record) => record.categoryId?.name || '-',
    },
    {
      title: '价格',
      dataIndex: 'price',
      key: 'price',
      render: (price) => `¥${price.toFixed(2)}`,
    },
    {
      title: '库存',
      dataIndex: 'stock',
      key: 'stock',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status, record) => (
        <Select
          value={status}
          style={{ width: 100 }}
          onChange={(value) => handleToggleStatus(record, value)}
        >
          <Option value="on">上架</Option>
          <Option value="off">下架</Option>
          <Option value="sold_out">售罄</Option>
        </Select>
      ),
    },
    {
      title: '推荐',
      dataIndex: 'isRecommended',
      key: 'isRecommended',
      render: (isRecommended, record) => (
        <Button
          type="text"
          icon={isRecommended ? <StarFilled style={{ color: '#faad14' }} /> : <StarOutlined />}
          onClick={() => handleToggleRecommend(record)}
        />
      ),
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除这个菜品吗？"
            onConfirm={() => handleDelete(record._id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="card-header">
        <div className="page-title" style={{ marginBottom: 0 }}>菜品管理</div>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          添加菜品
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={dishes}
        rowKey="_id"
        pagination={{ pageSize: 10 }}
      />

      <Modal
        title={editingDish ? '编辑菜品' : '添加菜品'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{
            status: 'on',
            isRecommended: false,
            stock: 999
          }}
        >
          <Form.Item
            name="name"
            label="菜品名称"
            rules={[{ required: true, message: '请输入菜品名称' }]}
          >
            <Input placeholder="请输入菜品名称" />
          </Form.Item>

          <Form.Item
            name="categoryId"
            label="菜品分类"
            rules={[{ required: true, message: '请选择菜品分类' }]}
          >
            <Select placeholder="请选择分类">
              {categories.map(cat => (
                <Option key={cat._id} value={cat._id}>{cat.name}</Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="image"
            label="菜品图片"
          >
            <Input placeholder="请输入图片URL" />
          </Form.Item>

          <Form.Item
            name="price"
            label="菜品价格"
            rules={[{ required: true, message: '请输入菜品价格' }]}
          >
            <InputNumber
              min={0}
              step={0.01}
              style={{ width: '100%' }}
              placeholder="请输入菜品价格"
              prefix="¥"
            />
          </Form.Item>

          <Form.Item
            name="stock"
            label="库存数量"
            rules={[{ required: true, message: '请输入库存数量' }]}
          >
            <InputNumber
              min={0}
              style={{ width: '100%' }}
              placeholder="请输入库存数量"
            />
          </Form.Item>

          <Form.Item
            name="description"
            label="菜品简介"
          >
            <TextArea rows={3} placeholder="请输入菜品简介" />
          </Form.Item>

          <Form.Item
            name="ingredients"
            label="食材说明"
          >
            <TextArea rows={2} placeholder="请输入食材说明" />
          </Form.Item>

          <Form.Item
            name="tags"
            label="口味标签"
          >
            <Input placeholder="多个标签用逗号分隔，如：微辣,不辣,香菜" />
          </Form.Item>

          <Form.Item label="规格设置（可选）">
            <Button type="dashed" onClick={addSpec} style={{ width: '100%', marginBottom: 12 }}>
              + 添加规格
            </Button>
            {specs.map((spec, index) => (
              <div key={index} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'center' }}>
                <Input
                  placeholder="规格名称"
                  value={spec.name}
                  onChange={(e) => updateSpec(index, 'name', e.target.value)}
                  style={{ flex: 1 }}
                />
                <InputNumber
                  placeholder="价格"
                  min={0}
                  step={0.01}
                  value={spec.price}
                  onChange={(value) => updateSpec(index, 'price', value)}
                  style={{ width: 100 }}
                />
                <InputNumber
                  placeholder="库存"
                  min={0}
                  value={spec.stock}
                  onChange={(value) => updateSpec(index, 'stock', value)}
                  style={{ width: 80 }}
                />
                <Button type="text" danger onClick={() => removeSpec(index)}>删除</Button>
              </div>
            ))}
          </Form.Item>

          <Form.Item
            name="isRecommended"
            label="设为推荐"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>

          <Form.Item
            name="status"
            label="上架状态"
            valuePropName="checked"
            getValueFromProps={(props) => props.value === 'on'}
            getValueFromEvent={(checked) => checked ? 'on' : 'off'}
          >
            <Switch checkedChildren="上架" unCheckedChildren="下架" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block>
              {editingDish ? '保存修改' : '添加菜品'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default Dishes;
